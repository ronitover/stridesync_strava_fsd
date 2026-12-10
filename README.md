# StrideSync

Live weekly goal tracking and a smarter activity feed. A MERN + TypeScript case-study project inspired by social fitness apps.

## Prerequisites

- Node.js 20+ (developed on Node 24 LTS)
- MongoDB running locally on `mongodb://127.0.0.1:27017` (or an Atlas URI)

## Setup

```bash
npm run install:all                        # installs root, server and client
cp server/.env.example server/.env         # then set JWT_SECRET to a long random string
npm run seed                               # loads deterministic demo data
npm run dev                                # API on :5050, client on :5173
```

Open http://localhost:5173.

The seed **deletes** users, activities and goals, so it refuses to run when `NODE_ENV=production` or when the connected database name doesn't end in `_dev` (default: `stridesync_dev`).

## Demo login

| Email | Password |
|---|---|
| `priya@demo.com` | `password123` |

Or click **Use demo account** on the login page. Priya starts at **12.0 / 20 km** on her weekly run goal. Log an 8 km / 44 min run to complete it and earn a "Longest run" badge. Re-run `npm run seed` to reset.

## Browser demo check

With `npm run dev` running, `npm run demo:check` re-seeds the database, drives the full demo in headless Chromium (Playwright), asserts the key numbers at each step, fails on any browser console error, saves 1280×800 screenshots to `docs/screenshots/`, and re-seeds again at the end. First run only: `npx playwright install chromium`.

## Deployment

The client deploys to **Vercel**, the API to **Render** and the database to **MongoDB Atlas**. Set them up in this order, because each step needs a URL from the one before.

### 1. MongoDB Atlas

1. Create a free **M0** cluster.
2. **Database Access**: add a database user with a password. Avoid `@ : / ? #` in the password, or URL-encode them.
3. **Network Access**: add `0.0.0.0/0`. Render's free tier has no fixed outbound IP addresses.
4. **Connect → Drivers**: copy the connection string and add the database name `stridesync_dev` before the `?`:
   ```
   mongodb+srv://<user>:<password>@<cluster>.mongodb.net/stridesync_dev?retryWrites=true&w=majority
   ```

### 2. Seed Atlas from your machine

```bash
MONGO_URI='mongodb+srv://<user>:<password>@<cluster>.mongodb.net/stridesync_dev?retryWrites=true&w=majority' npm run seed
```

A `MONGO_URI` on the command line overrides `server/.env`. The script prints the host it is about to reset. The same guards apply: it refuses to run when `NODE_ENV=production` or when the database name doesn't end in `_dev`. That is why the Atlas database is also called `stridesync_dev`.

### 3. Render (API)

Use **New → Blueprint** with the repo's `render.yaml`, or create a **Web Service** by hand:

| Setting | Value |
|---|---|
| Root directory | `server` |
| Build command | `npm install --include=dev && npm run build` |
| Start command | `npm start` |
| Health check path | `/api/health` |

Environment variables:

| Variable | Value |
|---|---|
| `MONGO_URI` | The Atlas connection string from step 1 |
| `JWT_SECRET` | A long random string, e.g. `openssl rand -hex 32` |
| `CLIENT_URL` | `http://localhost:5173` for now; you'll add the Vercel URL in step 5 |
| `TZ` | `Asia/Kolkata` |
| `NODE_ENV` | `production` |

The build command includes `--include=dev` because `NODE_ENV=production` makes npm skip devDependencies, and the build needs TypeScript. Render sets `PORT` itself; the server listens on it on `0.0.0.0`. Check that `https://<service>.onrender.com/api/health` returns `{"status":"ok"}`.

Free Render services sleep after about 15 minutes idle, so the first request after that takes up to a minute.

**Uploaded photos are temporary.** They are saved to `server/uploads` on Render's disk, which the free tier wipes on every redeploy and restart. Photos uploaded through the app then return 404; this is fine for a demo. The seeded demo photos are not affected: they ship in `server/seed/photos/` and are served at `/uploads/seed/`.

### 4. Vercel (client)

Import the repo and set:

| Setting | Value |
|---|---|
| Root directory | `client` |
| Framework preset | Vite (build `npm run build`, output `dist`) |
| `VITE_API_URL` | Your Render URL, e.g. `https://stridesync-api.onrender.com` (no trailing slash, no `/api`) |

`client/vercel.json` rewrites every route to `index.html`, so refreshing `/feed` or `/goals` works. `VITE_API_URL` is read at build time, so redeploy after changing it. The Maison Neue font files are gitignored, so the deployed site uses the Inter fallback unless you add licensed web font files.

### 5. Connect the two

On Render, set `CLIENT_URL` to your Vercel URL, comma-separated with any other origins you want to allow:

```
https://stridesync.vercel.app,http://localhost:5173
```

Saving the variable restarts the service. Then log in on the Vercel site with `priya@demo.com` / `password123`.

## Image credits

Photos: the login hero uses `client/public/images/login-hero.jpg` (set in `HERO_PHOTO` in `client/src/components/LoginHero.tsx`), and `npm run seed` attaches two photos from `server/seed/photos/` to demo activities. All three are free-licence images supplied by the project owner. Route thumbnails, empty-state illustrations and the logo are drawn in code.

## Typography

- **Maison Neue** (Milieu Grotesque, commercial licence) for headlines and body text. The font files live in `client/public/fonts/` and are **gitignored**, because a commercial font must not be redistributed in a public repo. Add your own licensed copies there (`MaisonNeueBook/Medium/Demi/Bold/ExtraBold/Black.otf`).
- **Inter** (Google Fonts, SIL Open Font Licence) for stats and numbers (pace, distance, time, counts), and as the fallback whenever Maison Neue isn't present.

## Notes

- The API runs on port **5050**, not 5000, because macOS's AirPlay Receiver occupies port 5000.
- Weeks run Monday 00:00 to Monday 00:00 in Asia/Kolkata. Past weeks are measured against each goal's current target.
