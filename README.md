# DigitalBoost PARENIN

Academic Project Management prototype: an integrated ERP pilot (5 modules), an executive dashboard and a
project management simulator.

> All companies, transactions and figures are **fictional simulation data**. They are not PARENIN records.
> No ERP product has been selected.

## 1. Run it on Windows

Extract the ZIP, open the `DigitalBoost-PARENIN` folder in VS Code, then open a terminal (PowerShell).

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Open http://localhost:5173. The app works immediately and saves data in your browser.
Stop it with `Ctrl + C`.

## 2. Add the Flask server and database (optional for local use)

Open a **second** terminal in the project folder:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe app.py
```

Check http://localhost:5000/api/health. Then create the file `frontend\.env.local` containing:

```
VITE_API_URL=http://localhost:5000
```

Restart `npm.cmd run dev`. The top bar now shows **Saved to server**. The SQLite file is in `backend\instance`.

## 3. Test

```powershell
cd frontend
npm.cmd test
npm.cmd run lint
npm.cmd run build

cd ..\backend
.\.venv\Scripts\python.exe -m unittest -v
```

## 4. Put it online

### Step A: GitHub
Create an empty repository on github.com, then in the project folder:

```powershell
git init
git add .
git commit -m "DigitalBoost PARENIN"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/digitalboost-parenin.git
git push -u origin main
```

If Git asks who you are: `git config --global user.name "Your Name"` and
`git config --global user.email "you@example.com"`, then commit again.

### Step B: Vercel (this alone gives you a browser link)
1. vercel.com > Add New > Project > import the repository.
2. Set **Root Directory** to `frontend` (framework: Vite).
3. Deploy. Each visitor's data is saved in their own browser.

### Step C: Render (shared server and PostgreSQL)
1. render.com > New > Blueprint > select the repository (`render.yaml` is read automatically).
2. When asked for `ALLOWED_ORIGINS`, enter your Vercel address, for example `https://your-app.vercel.app`
   (no slash at the end).
3. Copy the API address Render gives you and open `<address>/api/health`.
4. Vercel > Project > Settings > Environment Variables: add `VITE_API_URL` = that address. **Redeploy.**

**Free plan limits on Render:** the server sleeps after 15 minutes without traffic and takes about a minute to
wake; a free database **expires 30 days after creation**; one free database per workspace.
Create it close to your presentation, and open the site a few minutes before presenting.
Details: https://render.com/docs/free

## 5. Five-minute demonstration

1. **Dashboard** (top menu): note active rentals, revenue and alerts.
2. **Sales & Rental > New rental**: stock drops and an invoice is generated. Check Inventory, Finance, Dashboard.
3. **Service loop**: SRV-0005 is waiting for a part. In **Purchasing**, approve, send and receive PO-0006.
   In **After-Sales**, press *Parts* on SRV-0005, then *Complete*. The invoice appears in **Finance**.
4. **Roles**: switch *Demo role* to Finance and show that purchase approval is disabled.
5. **Project Simulator > Risks**: fund a response for R1. **Run to next event** and decide. Show Performance
   (CPI, SPI, S-curve), Schedule (Gantt) and Change requests (CR-002 is blocked as out of scope).

Reset the ERP data with the arrow button in the top bar, and the project with **Restart** in the simulator.

## 6. How the simulator calculates

| Indicator | Meaning |
|---|---|
| BAC | 174,000 TND of work packages. The 26,000 TND contingency is held separately (ceiling 200,000) |
| PV | Budget planned up to the current week |
| EV | Budget value of the work actually completed |
| AC | Earned work (adjusted for efficiency) + event, risk and change costs + 700 TND per lost week |
| CPI / SPI | EV / AC and EV / PV |
| SPI(t) | Completed baseline weeks / elapsed weeks |
| EAC | AC + remaining work at planned cost x efficiency factor (events are treated as one-off) |
| EAC if CPI persists | AC + (BAC - EV) / CPI |
| Contingency used | Cost above earned value (AC - EV) |

**From the decisions document:** schedule, milestones, budget categories, users, roles, quality targets,
risks and their ratings, scope, communications and supplier criteria.

**Simulator assumptions (say so if asked):** weekly spread of the budget, events and their impacts, risk response
costs, resource load percentages, quality starting values, delay and over-allocation costs, 19% VAT, and the two
sample change requests.

## 7. Known limits

- ERP and simulator rules run in the browser. The Flask server stores data, checks integrity (for example no
  negative stock) and rejects saves based on outdated data.
- *Demo role* only illustrates role-based access. There is **no login or security**: anyone with the link can
  edit or erase the shared online data. Never enter real or confidential information.
- CSV export is provided for Power BI; there is no embedded Power BI report.

## Design

Flat yellow and black, using the logo yellow `#F5D000`. Colours and layout are in `frontend/src/styles.css`
(change `--yellow` at the top to adjust it). The site opens on the About page.

## Logo

The app shows `frontend/public/parenin-logo.png` if that file exists, otherwise the image on PARENIN's website,
otherwise the name as text. To keep a local copy (PowerShell, from the project folder):

```powershell
Invoke-WebRequest https://www.parenin.com.tn/assets/images/logo.png -OutFile frontend\public\parenin-logo.png
```

The name and logo belong to PARENIN. Ask for permission before sharing the site publicly, and keep the
"not an official website" notice.

## Folder guide

```
frontend/src/data    demo data, project baseline, simulator events
frontend/src/store   ERP rules, dashboard calculations, simulator engine, saving
frontend/src/pages   one file per screen (simulator tabs in pages/sim)
backend/app.py       REST API and database
```

API: `GET|PUT|DELETE /api/workspaces/demo` and `GET /api/workspaces/demo/invoices` (or any other collection).
