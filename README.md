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

### Analytics

Off unless `VITE_ANALYTICS_PROVIDER=umami` and the Umami script URL and website id are set
(`.env.example`). Events are allow-listed in `src/analytics/events.js` and never carry personal data.
