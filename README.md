# Camping Availability Browser

A Next.js app for browsing NY State Parks camping availability, with API routes that fetch and parse data from Reserve America.

Currently configured for **Beaver Pond State Park** (Harriman State Park area).

## Quick start

```bash
cd ~/Documents/GitHub/camping
npm install
npm run dev
```

Open http://localhost:3000

## Project layout

```
camping/
├── docs/reserve-america-api.md   # How availability data is fetched (read this first)
├── src/
│   ├── app/                      # Next.js App Router (pages + API routes)
│   ├── components/               # React UI components
│   └── lib/
│       ├── server/               # Reserve America proxy + HTML parser
│       ├── api.ts                # Client-side API helpers
│       └── types.ts              # Shared types
└── public/                       # Static assets
```

## Features

- **Weekend Finder** — scans **Friday → Saturday** and **Saturday → Sunday** (1 night each)
- **Fri → Sun tab** — scans full **Friday → Sunday** weekends (2 nights)
- **Quick presets** — one-click jump to this weekend or next weekend's trips
- **Date Search** — drill into a specific trip and see bookable sites
- **2-Week Grid** — calendar matrix across all sites

## API routes

| Endpoint | Description |
|----------|-------------|
| `GET /api/parks` | Configured campgrounds |
| `GET /api/availability/weekends?parkId=392&weeks=8` | Scan weekend trip availability |
| `GET /api/availability/matrix?parkId=392&startDate=2026-06-20` | 2-week calendar grid |
| `GET /api/availability/search?parkId=392&arrival=2026-06-28&nights=2` | Sites available for specific dates |
| `GET /api/sites/:siteId/details?parkId=392` | Site photos, map position, attributes |
| `GET /api/parks/:parkId/map` | Campground SVG map fragments |

See [docs/reserve-america-api.md](docs/reserve-america-api.md) for the underlying Reserve America endpoints and parsing notes.

## Adding more parks

Edit `src/lib/server/parks.ts` with the park's `contractCode`, `parkId`, `slug`, and `baseUrl`.