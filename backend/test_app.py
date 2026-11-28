import unittest

from app import COLLECTIONS, create_app, database_url


def payload(revision=0, qty=3):
    erp = {name: [] for name in COLLECTIONS}
    erp["seq"] = {"ITM": 1}
    erp["items"] = [{"id": "ITM-0001", "name": "Test item", "qty": qty}]
    return {"revision": revision, "erp": erp, "simulation": {"plan": [1, 2], "week": 0}}


class ApiTest(unittest.TestCase):
    def setUp(self):
        self.app = create_app({"SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:", "TESTING": True})
        self.client = self.app.test_client()
        self.url = "/api/workspaces/demo"

    def test_health(self):
        self.assertEqual(self.client.get("/api/health").status_code, 200)

    def test_save_and_read(self):
        self.assertEqual(self.client.get(self.url).status_code, 404)
        self.assertEqual(self.client.put(self.url, json=payload()).json["revision"], 1)
        body = self.client.get(self.url).json
        self.assertEqual(body["erp"], payload()["erp"])
        self.assertEqual(body["simulation"], payload()["simulation"])
        self.assertEqual(self.client.get(self.url + "/items").json[0]["qty"], 3)

    def test_update_and_stale_save_is_rejected(self):
        self.client.put(self.url, json=payload())
        self.assertEqual(self.client.put(self.url, json=payload(1, qty=9)).json["revision"], 2)
        for stale in (0, 1):
            response = self.client.put(self.url, json=payload(stale, qty=1))
            self.assertEqual(response.status_code, 409)
            self.assertEqual(response.json["erp"]["items"][0]["qty"], 9)

    def test_invalid_data(self):
        duplicate = payload()
        duplicate["erp"]["items"] *= 2
        for bad in (None, {}, payload(qty=-1), payload(-1), duplicate):
            self.assertEqual(self.client.put(self.url, json=bad).status_code, 400)
        self.assertEqual(self.client.get(self.url).status_code, 404)

    def test_delete_and_bad_names(self):
        self.client.put(self.url, json=payload())
        self.assertEqual(self.client.delete(self.url).status_code, 204)
        self.assertEqual(self.client.get(self.url).status_code, 404)
        self.assertEqual(self.client.get("/api/workspaces/bad%20name").status_code, 400)

    def test_postgres_url(self):
        import os
        os.environ["DATABASE_URL"] = "postgres://u:p@host/db"
        try:
            self.assertEqual(database_url(), "postgresql+psycopg://u:p@host/db")
        finally:
            del os.environ["DATABASE_URL"]


if __name__ == "__main__":
    unittest.main()
