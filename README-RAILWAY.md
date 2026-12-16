# Deploy DailyFlow on Railway

This is the new-design DailyFlow (navy & emerald, Today's Flow dashboard,
Islamic & Shamsi calendar) packaged as a normal Node.js website so it can
run on Railway with a public link. Your data (tasks, expenses, notes…)
is saved in a SQLite database on a Railway **Volume**, so it survives
redeploys.

## Honest note about Railway pricing (checked December 2026)

- New accounts start with a **30-day trial with a one-time $5 credit**,
  no credit card required.
- After that there is a **Free plan: $0/month with $5 of usage credits
  every month, no credit card required.** Limits: 1 project, up to
  0.5 GB RAM per service, 0.5 GB volume storage, and the service
  **sleeps after a few minutes of no traffic** (first visit after sleep
  takes a few seconds to wake). DailyFlow is small, so it can run on
  this, but if the monthly credit runs out the service pauses until the
  next month.
- The **Hobby plan is $5/month and requires a credit card.** It keeps
  the site always-on and gives more storage. Only upgrade if you want
  that — it is not required to start.
- Terms can change; check https://railway.com/pricing before upgrading.

## Steps

### 1. Put this code on GitHub
Extract this zip over your DailyFlow project (or into a new folder),
commit, and push to your GitHub repo (`asadwrits2-alt/dailyflow`).
Do **not** commit a real `.env` file or the `data/` folder.

### 2. Create the Railway project
1. Go to https://railway.app and sign in with GitHub.
2. **New Project → Deploy from GitHub repo** → choose `dailyflow`.
3. Railway detects Node.js and `railway.json` automatically
   (build with Nixpacks, start `npm start`, health check `/healthz`).
   The first deploy may fail or restart until the variables and volume
   below are set — that is normal.

### 3. Add a Volume (so your data is not lost)
1. Open your service → **Settings** (or right-click the service →
   **Attach Volume**).
2. Create a volume and set the **mount path** to exactly:

   ```
   /data
   ```

### 4. Set variables
Service → **Variables** → add:

| Variable | Value |
|---|---|
| `DATA_DIR` | `/data` |
| `NODE_ENV` | `production` |
| `SESSION_SECRET` | a long random string (64+ characters). Generate one with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` — paste it directly into Railway, never share it in chat. |

Do **not** set `PORT` — Railway provides it. Leave the `TURSO_*`
variables unset on Railway (they are only for Render hosting).

### 5. Generate your public link
Service → **Settings → Networking → Generate Domain**.
You get a link like `https://dailyflow-production.up.railway.app`.

Then go back to **Variables** and add:

| Variable | Value |
|---|---|
| `APP_URL` | your generated link, e.g. `https://dailyflow-production.up.railway.app` |

Railway redeploys automatically after variable changes.

### 6. First-time setup
Open your public link. DailyFlow shows the **setup page** — create your
administrator account (name, email, password). After that, everyone who
opens the link sees the login page; only people with an account can see
data. Keep your admin password safe.

## Updating later
Push new code to GitHub — Railway redeploys automatically. Your data
stays on the `/data` volume. You can also download a database backup
any time from **Settings → Backup** inside DailyFlow.

## Troubleshooting
- **Data disappeared after redeploy** → the Volume is missing or not
  mounted at `/data`, or `DATA_DIR` is not set to `/data`.
- **Login keeps logging you out** → `SESSION_SECRET` is not set (a
  temporary one is generated each restart).
- **Site is slow on first visit** → normal on the Free plan; the
  service was asleep and is waking up.
- **Health check failing** → check the deploy logs; the app must listen
  on Railway's `PORT` (it does) and answer `/healthz`.
