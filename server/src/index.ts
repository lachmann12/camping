import cors from "cors";
import express from "express";
import { PARKS } from "./parks.js";
import { fetchMatrix, fetchSearch } from "./reserveAmerica.js";
import { fetchSiteDetails, getCampgroundMapSvgs } from "./siteDetails.js";
import { scanWeekends, type WeekendTripType } from "./weekends.js";

const app = express();
const PORT = Number(process.env.PORT ?? 3001);

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/parks", (_req, res) => {
  res.json(PARKS);
});

app.get("/api/availability/matrix", async (req, res) => {
  try {
    const parkId = Number(req.query.parkId ?? 392);
    const startDate = String(req.query.startDate ?? new Date().toISOString().slice(0, 10));
    const startIdx = Number(req.query.startIdx ?? 0);

    const data = await fetchMatrix(parkId, startDate, startIdx);
    res.json({ parkId, startDate, startIdx, ...data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err instanceof Error ? err.message : "Unknown error" });
  }
});

app.get("/api/availability/search", async (req, res) => {
  try {
    const parkId = Number(req.query.parkId ?? 392);
    const arrival = String(req.query.arrival ?? new Date().toISOString().slice(0, 10));
    const nights = Number(req.query.nights ?? 2);
    const startIdx = Number(req.query.startIdx ?? 0);

    const data = await fetchSearch(parkId, arrival, nights, startIdx);
    res.json({ parkId, startIdx, ...data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err instanceof Error ? err.message : "Unknown error" });
  }
});

app.get("/api/sites/:siteId/details", async (req, res) => {
  try {
    const parkId = Number(req.query.parkId ?? 392);
    const siteId = String(req.params.siteId);
    const data = await fetchSiteDetails(parkId, siteId);
    res.json({ parkId, ...data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err instanceof Error ? err.message : "Unknown error" });
  }
});

app.get("/api/parks/:parkId/map", async (req, res) => {
  try {
    const parkId = Number(req.params.parkId);
    const data = await getCampgroundMapSvgs(parkId);
    res.json({ parkId, ...data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err instanceof Error ? err.message : "Unknown error" });
  }
});

app.get("/api/availability/weekends", async (req, res) => {
  try {
    const parkId = Number(req.query.parkId ?? 392);
    const weeks = Math.min(Number(req.query.weeks ?? 8), 16);
    const from = req.query.from ? String(req.query.from) : undefined;
    const tripTypes = req.query.trips
      ? String(req.query.trips)
          .split(",")
          .filter(Boolean) as WeekendTripType[]
      : undefined;

    const data = await scanWeekends(parkId, weeks, from, tripTypes);
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err instanceof Error ? err.message : "Unknown error" });
  }
});

app.listen(PORT, () => {
  console.log(`Camping API listening on http://localhost:${PORT}`);
});