# Deploying Astro Trader to Vercel — Step by Step

## Prerequisites

- **Node.js 18+** installed ([nodejs.org](https://nodejs.org))
- **Git** installed
- **GitHub account** (free)
- **Vercel account** (free — sign up at [vercel.com](https://vercel.com) with GitHub)
- On **Mac**: Xcode Command Line Tools (`xcode-select --install`)
- On **Linux**: `sudo apt install build-essential python3`
- On **Windows**: Use WSL2 (Ubuntu) or install windows-build-tools

The build tools are needed because `swisseph` is a native C module that compiles during install.

---

## Step 1: Extract and set up the project

```bash
# Extract the tarball
tar xzf astro-trader.tar.gz
cd astro-trader

# Install dependencies (this compiles the Swiss Ephemeris C library)
npm install
```

If `npm install` fails on `swisseph`, it's almost always missing build tools.
On Mac: `xcode-select --install`. On Ubuntu: `sudo apt install build-essential`.

---

## Step 2: Test locally

```bash
npm run dev
```

Open **http://localhost:3000** — you should see planet positions loaded from the Swiss Ephemeris.

Test the API directly:
```bash
curl -X POST http://localhost:3000/api/ephemeris \
  -H "Content-Type: application/json" \
  -d '{"action":"positions","params":{"year":2026,"month":3,"day":27,"hour":12}}'
```

You should get back precise planetary positions (sub-arcsecond accuracy).

---

## Step 3: Push to GitHub

```bash
# Initialize git
git init
git add .
git commit -m "Initial commit — Astro Trader with Swiss Ephemeris"

# Create a repo on GitHub (github.com/new), then:
git remote add origin https://github.com/YOUR_USERNAME/astro-trader.git
git branch -M main
git push -u origin main
```

---

## Step 4: Deploy to Vercel

### Option A: Vercel Dashboard (easiest)

1. Go to [vercel.com/new](https://vercel.com/new)
2. Click **"Import Git Repository"**
3. Select your `astro-trader` repo
4. Vercel auto-detects Next.js — leave all settings as default
5. Click **Deploy**
6. Wait 1-2 minutes for build (it compiles the C library during build)
7. You get a URL like `astro-trader-xyz.vercel.app`

### Option B: Vercel CLI

```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy (follow the prompts)
vercel

# For production:
vercel --prod
```

---

## Step 5: Verify the deployment

Visit your Vercel URL and confirm planets load. Then test the API:

```bash
curl -X POST https://YOUR-APP.vercel.app/api/ephemeris \
  -H "Content-Type: application/json" \
  -d '{"action":"natal","params":{"year":1992,"month":1,"day":2,"hour":17,"minute":36,"latitude":41.88,"longitude":-87.63}}'
```

You should get back a full natal chart with Placidus house cusps.

---

## Troubleshooting

### Build fails with "node-gyp" errors
The `swisseph` package needs to compile C code. Vercel's build environment has
build tools pre-installed, so this usually works. If it doesn't:

1. Make sure `package.json` doesn't have `"type": "module"` (swisseph uses Commonjs)
2. Try pinning Node version in `package.json`:
   ```json
   "engines": { "node": "20.x" }
   ```

### "Cannot find module 'swisseph'" at runtime
Add to `next.config.js`:
```js
experimental: {
  serverComponentsExternalPackages: ['swisseph'],
}
```
This tells Next.js not to bundle the native module with webpack.

### API returns 500 error
Check Vercel function logs: Dashboard → Your Project → Deployments → Functions → Logs.
Most common cause: the native binary compiled on your Mac won't run on Vercel's Linux.
Fix: Let Vercel compile it during its own build step (don't commit `node_modules`).

### Ephemeris data files?
Not needed! The project uses **Moshier mode** (`SEFLG_MOSEPH`), which is a built-in
analytical ephemeris with ~1 arcsecond accuracy. No `.se1` files to download or deploy.
For even higher precision, you can switch to Swiss Ephemeris mode and bundle the data
files, but Moshier is more than accurate enough for astrological work.

---

## Next Steps: Migrating the Full UI

The standalone `astrology-trading-calendar.html` has the complete UI. To migrate:

1. **Copy the CSS** into `app/globals.css` and import it in `layout.js`
2. **Convert the HTML** to React JSX in `app/page.js`
3. **Replace local calculations** with API calls:
   - `getPlanetaryPositions(jd)` → `await apiCall('positions', {year,month,day,hour})`
   - `calcHouseCusps(jd, lat, lon)` → `await apiCall('natal', {year,month,day,hour,minute,lat,lon})`
   - The scoring engine already runs server-side via the `transits` action
4. **Cache natal chart data** in React state so you only compute it once
5. **Batch transit requests** — the `transits` action accepts a `days` param, so one
   API call can score an entire month

The API structure is designed so the frontend stays thin (display + interaction)
while all astronomy runs on the server with Swiss Ephemeris precision.
