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

## Image credits

No third-party photos are bundled. All visuals are drawn in code: the WebGL login hero, route thumbnails, empty-state illustrations and the logo. The login hero has an optional photo slot (`HERO_PHOTO` in `client/src/components/LoginHero.tsx`). If you add a free-licence image (Unsplash or Pexels) to `client/public/images/`, credit the photographer, source link and licence here.

## Typography

- **Maison Neue** (Milieu Grotesque, commercial licence) for headlines and body text. The font files live in `client/public/fonts/` and are **gitignored**, because a commercial font must not be redistributed in a public repo. Add your own licensed copies there (`MaisonNeueBook/Medium/Demi/Bold/ExtraBold/Black.otf`).
- **Inter** (Google Fonts, SIL Open Font Licence) for stats and numbers (pace, distance, time, counts), and as the fallback whenever Maison Neue isn't present.

## Notes

- The API runs on port **5050**, not 5000, because macOS's AirPlay Receiver occupies port 5000.
- Weeks run Monday 00:00 to Monday 00:00 in Asia/Kolkata. Past weeks are measured against each goal's current target.
