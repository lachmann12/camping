# Camping Availability Browser

A React app for browsing NY State Parks camping availability, backed by a Node proxy that fetches data from Reserve America.

Currently configured for **Beaver Pond State Park** (Harriman State Park area).

## Quick start

```bash
cd ~/Documents/GitHub/camping
npm install --cache /tmp/npm-cache-camping          # root (concurrently)
npm install --cache /tmp/npm-cache-camping --prefix web
npm install --cache /tmp/npm-cache-camping --prefix server
npm run dev
```

- Web UI: http://localhost:5173
- API: http://localhost:3001

## Project layout

```
camping/
├── docs/reserve-america-api.md   # How availability data is fetched (read this first)
├── server/                       # Express proxy + HTML parser → JSON API
└── web/                          # React + Vite frontend
```

## Features

- **Weekend Finder** — scans **Friday → Saturday** and **Saturday → Sunday** (1 night each)
- **Fri → Sun tab** — scans full **Friday → Sunday** weekends (2 nights)
- **Quick presets** — one-click jump to this weekend or next weekend's trips
- **Date Search** — drill into a specific trip and see bookable sites
- **2-Week Grid** — calendar matrix across all sites

## API (local proxy)

| Endpoint | Description |
|----------|-------------|
| `GET /api/parks` | Configured campgrounds |
| `GET /api/availability/weekends?parkId=392&weeks=8` | Scan weekend trip availability |
| `GET /api/availability/matrix?parkId=392&startDate=2026-06-20` | 2-week calendar grid |
| `GET /api/availability/search?parkId=392&arrival=2026-06-28&nights=2` | Sites available for specific dates |

See [docs/reserve-america-api.md](docs/reserve-america-api.md) for the underlying Reserve America endpoints and parsing notes.

## Adding more parks

Edit `server/src/parks.ts` with the park's `contractCode`, `parkId`, `slug`, and `baseUrl`.