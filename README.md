# Shades — Frontend

React 19 + Vite client for **Shades**, a live globe of Delhi NCR where people with niche taste in
music, films and books find each other.

## Docs

- [v3 spec (source of truth)](../docs/v3/SHADES_V3_SPEC.md)
- [Agent rules](../docs/v3/AGENT_RULES.md) · [Decisions](../docs/v3/DECISIONS.md) · [Changelog](../docs/v3/CHANGELOG.md)
- Older v1/v2 docs are history only: [archive](../docs/archive/)

## Getting Started

### Prerequisites

- Node.js **20+**
- The backend running locally on `http://localhost:5000` (or update `VITE_API_URL` in `.env`)

### Install

```bash
cd frontend
npm install
cp .env.example .env   # every variable is explained in .env.example
```

### Run

```bash
npm run dev
```

Visit [http://localhost:5173](http://localhost:5173). The first visit plays the intro over the globe;
replay it from Settings, or open `/?intro=1`. Its copy and art live in `src/intro/introConfig.js`.

### Test and lint

```bash
npm test
npm run lint
```

### Build

```bash
npm run build
npm run preview
```

### Avatars

The preset avatars are built from the originals in `avatars-src/` (`av01.jpg` … — the file name is
the id stored on users, so never rename or remove one without a migration). Optional crops go in
`avatars-src/crops.json`: `{ "av24": { "x": 0.5, "y": 0.65, "zoom": 1.6 } }` (crop centre as a
fraction of width / height; zoom 1 = the largest square that fits). To swap or add art, drop the
file in and run:

```bash
npm run avatars
```

It writes content-hashed WebP files to `public/avatars/`, `src/constants/avatars.json`, and the
256 px JPEGs + manifest the backend uses for share cards (`../backend/src/assets/avatars/`). Commit
both repos.

### Analytics

Off unless `VITE_ANALYTICS_PROVIDER=umami` and the Umami script URL and website id are set
(`.env.example`). Events are allow-listed in `src/analytics/events.js` and never carry personal data.
