"""DigitalBoost PARENIN REST API.

The API stores each workspace in a database (SQLite locally, PostgreSQL online).
Business rules run in the React app; the server validates data integrity and
rejects saves that would overwrite newer data.
"""
import os
import re
from datetime import datetime, timezone

from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.exc import IntegrityError

COLLECTIONS = (
    "customers", "suppliers", "items", "quotes", "rentals", "sales",
    "purchases", "tickets", "invoices", "bills", "movements", "events",
)
KEY_PATTERN = re.compile(r"^[A-Za-z0-9_-]{1,64}$")

db = SQLAlchemy()


class Workspace(db.Model):
    key = db.Column(db.String(64), primary_key=True)
    revision = db.Column(db.Integer, nullable=False)
    sequences = db.Column(db.JSON, nullable=False)
    simulation = db.Column(db.JSON, nullable=False)
    updated_at = db.Column(db.DateTime(timezone=True), nullable=False)


class Record(db.Model):
    workspace_key = db.Column(db.String(64), db.ForeignKey("workspace.key"), primary_key=True)
    collection = db.Column(db.String(32), primary_key=True)
    record_id = db.Column(db.String(32), primary_key=True)
    position = db.Column(db.Integer, nullable=False)
    data = db.Column(db.JSON, nullable=False)


def database_url():
    url = os.environ.get("DATABASE_URL", "sqlite:///digitalboost.db")
    # Hosting providers give postgres:// links; SQLAlchemy needs the driver name
    return re.sub(r"^postgres(ql)?://", "postgresql+psycopg://", url)


def validate(body):
    """Return an error message, or None when the data is acceptable."""
    if not isinstance(body, dict):
        return "Send a JSON object."
    revision = body.get("revision")
    if type(revision) is not int or revision < 0:
        return "revision must be a whole number."
    erp, simulation = body.get("erp"), body.get("simulation")
    if not isinstance(erp, dict) or not isinstance(erp.get("seq"), dict):
        return "erp data is missing."
    if not isinstance(simulation, dict) or not isinstance(simulation.get("plan"), list):
        return "simulation data is missing."
    for name in COLLECTIONS:
        rows = erp.get(name)
        if not isinstance(rows, list):
            return f"erp.{name} must be a list."
        ids = set()
        for row in rows:
            rid = row.get("id") if isinstance(row, dict) else None
            if not isinstance(rid, str) or not 0 < len(rid) <= 32:
                return f"Every record in {name} needs a short text id."
            if rid in ids:
                return f"Duplicate id {rid} in {name}."
            ids.add(rid)
    for item in erp["items"]:
        if type(item.get("qty")) is not int or item["qty"] < 0:
            return f"Stock for {item['id']} must be a whole number, zero or more."
    return None


def read_collection(key, name):
    rows = db.session.scalars(
        db.select(Record).filter_by(workspace_key=key, collection=name).order_by(Record.position)
    )
    return [row.data for row in rows]


def serialize(workspace):
    erp = {name: read_collection(workspace.key, name) for name in COLLECTIONS}
    erp["seq"] = workspace.sequences
    return {"revision": workspace.revision, "erp": erp, "simulation": workspace.simulation}


def create_app(config=None):
    app = Flask(__name__)
    app.config.update(SQLALCHEMY_DATABASE_URI=database_url(), MAX_CONTENT_LENGTH=2 * 1024 * 1024,
                      SQLALCHEMY_ENGINE_OPTIONS={"pool_pre_ping": True})
    app.config.update(config or {})
    origins = os.environ.get("ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
    CORS(app, resources={r"/api/*": {"origins": [o.strip().rstrip("/") for o in origins.split(",")]}})
    db.init_app(app)
    with app.app_context():
        db.create_all()

    def error(message, status):
        return jsonify(error=message), status

    @app.before_request
    def check_key():
        key = (request.view_args or {}).get("key")
        if key is not None and not KEY_PATTERN.match(key):
            return error("Invalid workspace name.", 400)

    @app.errorhandler(413)
    def too_large(_):
        return error("The data is too large.", 413)

    @app.get("/")
    @app.get("/api/health")
    def health():
        return jsonify(status="ok", service="DigitalBoost PARENIN API", data="Illustrative academic simulation data")

    @app.get("/api/workspaces/<key>")
    def get_workspace(key):
        workspace = db.session.get(Workspace, key)
        return jsonify(serialize(workspace)) if workspace else error("Workspace not found.", 404)

    @app.get("/api/workspaces/<key>/<name>")
    def get_collection(key, name):
        if name not in COLLECTIONS:
            return error("Unknown collection.", 404)
        if not db.session.get(Workspace, key):
            return error("Workspace not found.", 404)
        return jsonify(read_collection(key, name))

    @app.put("/api/workspaces/<key>")
    def put_workspace(key):
        body = request.get_json(silent=True)
        problem = validate(body)
        if problem:
            return error(problem, 400)
        erp, expected = body["erp"], body["revision"]
        values = {"revision": expected + 1, "sequences": erp["seq"], "simulation": body["simulation"],
                  "updated_at": datetime.now(timezone.utc)}

        def conflict():
            db.session.rollback()
            current = db.session.get(Workspace, key)
            if not current:
                return error("The workspace was removed. Reload the page.", 400)
            return jsonify(serialize(current)), 409

        if expected == 0:
            db.session.add(Workspace(key=key, **values))
            try:
                db.session.flush()
            except IntegrityError:
                return conflict()
        else:
            # One conditional UPDATE, so two simultaneous saves cannot both succeed
            result = db.session.execute(
                db.update(Workspace).where(Workspace.key == key, Workspace.revision == expected).values(**values))
            if result.rowcount != 1:
                return conflict()
        db.session.execute(db.delete(Record).where(Record.workspace_key == key))
        db.session.add_all(
            Record(workspace_key=key, collection=name, record_id=row["id"], position=index, data=row)
            for name in COLLECTIONS for index, row in enumerate(erp[name]))
        db.session.commit()
        return jsonify(revision=expected + 1)

    @app.delete("/api/workspaces/<key>")
    def delete_workspace(key):
        db.session.execute(db.delete(Record).where(Record.workspace_key == key))
        db.session.execute(db.delete(Workspace).where(Workspace.key == key))
        db.session.commit()
        return "", 204

    return app


if __name__ == "__main__":
    create_app().run(port=5000, debug=os.environ.get("FLASK_DEBUG") == "1")
