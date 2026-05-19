# Shades — Frontend

React 19 + Vite client for **Shades**, a social platform that shows the world through category lenses (Music, Cinema, Books, Hobbies & Travel, Mood).

## Docs

- [Product specification](../docs/PRODUCT.md)
- [Frontend architecture](../docs/FRONTEND_ARCHITECTURE.md)
- [Backend architecture](../docs/BACKEND_ARCHITECTURE.md)

## Getting Started

### Prerequisites

- Node.js **20+**
- The backend running locally on `http://localhost:5000` (or update `VITE_API_URL` in `.env`)

### Install

```bash
cd frontend
npm install
cp .env.example .env   # adjust if backend lives elsewhere
```

### Run

```bash
npm run dev
```

Visit [http://localhost:5173](http://localhost:5173).

### Build

```bash
npm run build
npm run preview
```
