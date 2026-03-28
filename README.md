# Astro Trader — Celestial Financial Calendar

Astrology-based trading calendar powered by **Swiss Ephemeris** (via `swisseph` npm package), running on **Next.js** and deployable to **Vercel**.

## Architecture

```
┌─────────────────────────────────┐
│  Browser (React Client)         │
│  - Calendar UI                  │
│  - Day scoring / color coding   │
│  - Aspect display               │
│  - House overlays               │
│                                 │
│  Calls /api/ephemeris           │
└──────────┬──────────────────────┘
           │ POST JSON
           ▼
┌─────────────────────────────────┐
│  Vercel Serverless Function     │
│  app/api/ephemeris/route.js     │
│                                 │
│  - Swiss Ephemeris (native C)   │
│  - Natal chart calculation      │
│  - Transit positions            │
│  - House cusps (Placidus)       │
│  - Day scoring engine           │
└─────────────────────────────────┘
```

## API Endpoints

### `POST /api/ephemeris`

All requests use the same endpoint with an `action` field:

#### Get planet positions
```json
{
  "action": "positions",
  "params": { "year": 2026, "month": 3, "day": 27, "hour": 12 }
}
```

#### Calculate natal chart
```json
{
  "action": "natal",
  "params": {
    "year": 1992, "month": 1, "day": 2,
    "hour": 17, "minute": 36,
    "latitude": 41.88, "longitude": -87.63
  }
}
```

#### Get scored transit days
```json
{
  "action": "transits",
  "params": {
    "startYear": 2026, "startMonth": 3, "startDay": 1,
    "days": 31,
    "natalPositions": { ... },
    "natalHouses": { ... }
  }
}
```

## Setup & Deploy

### 1. Clone and install

```bash
git clone <your-repo>
cd astro-trader
npm install
```

> **Note:** `swisseph` is a native C module. It compiles during `npm install`.
> On macOS you may need Xcode CLI tools. On Linux, `build-essential`.

### 2. Run locally

```bash
npm run dev
```

Open http://localhost:3000 — you should see planet positions loaded from Swiss Ephemeris.

### 3. Deploy to Vercel

```bash
# Install Vercel CLI if you haven't
npm i -g vercel

# Deploy
vercel
```

Or connect your GitHub repo to Vercel for automatic deployments.

### Important: Vercel + Native Modules

The `swisseph` package uses native C bindings (node-gyp). Vercel's Node.js runtime supports this, but:

- Make sure your `next.config.js` has `serverComponentsExternalPackages: ['swisseph']`
- The API route runs in Node.js runtime (not Edge) — this is the default
- If you hit build issues, add to `vercel.json`:

```json
{
  "functions": {
    "app/api/ephemeris/route.js": {
      "runtime": "nodejs20.x",
      "maxDuration": 30
    }
  }
}
```

## Project Structure

```
astro-trader/
├── app/
│   ├── layout.js          # Root layout
│   ├── page.js             # Main UI (React client component)
│   └── api/
│       └── ephemeris/
│           └── route.js    # Swiss Ephemeris API endpoint
├── lib/
│   └── ephemeris.js        # Swiss Ephemeris wrapper & scoring engine
├── next.config.js
├── package.json
└── README.md
```

## Accuracy

Swiss Ephemeris uses JPL DE431 ephemeris data — the same dataset used by NASA.
Planetary positions are accurate to **sub-arcsecond** precision.

## Migrating the HTML UI

The standalone HTML version (`astrology-trading-calendar.html`) contains the full
calendar UI with all styling and interaction logic. To migrate:

1. Convert the HTML/CSS to React components in `app/page.js`
2. Replace all `getPlanetaryPositions(jd)` calls with `await apiCall('positions', ...)`
3. Replace `calcHouseCusps(...)` with the `natal` API action
4. The scoring engine is already on the server in `lib/ephemeris.js`

## License

Swiss Ephemeris is licensed under AGPL or requires a commercial license.
See https://www.astro.com/swisseph/ for details.
