import { enrichSitesWithImages, parkPhotoUrl } from "./images.js";
import {
  getPark,
  parkCalendarUrl,
  parkCampgroundUrl,
  campsiteDetailsUrl,
  svgFragmentUrl,
  type Park,
} from "./parks.js";
import { parseMatrixHtml, parseSearchHtml } from "./parser.js";

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

interface Session {
  cookie: string;
  createdAt: number;
}

const sessions = new Map<number, Session>();
const SESSION_TTL_MS = 10 * 60 * 1000;

function formatDate(date: Date): string {
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const y = date.getFullYear();
  return `${m}/${d}/${y}`;
}

function parseIsoDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return formatDate(new Date(y, m - 1, d));
}

async function ensureSession(park: Park): Promise<string> {
  const existing = sessions.get(park.parkId);
  if (existing && Date.now() - existing.createdAt < SESSION_TTL_MS) {
    return existing.cookie;
  }

  const res = await fetch(parkCampgroundUrl(park), {
    headers: { "User-Agent": USER_AGENT },
    redirect: "follow",
  });

  const setCookies = res.headers.getSetCookie?.() ?? [];
  const cookie = setCookies
    .map((c) => c.split(";")[0])
    .filter(Boolean)
    .join("; ");

  if (!cookie) {
    throw new Error("Failed to establish Reserve America session");
  }

  sessions.set(park.parkId, { cookie, createdAt: Date.now() });
  return cookie;
}

async function fetchWithSession(park: Park, url: string, init?: RequestInit): Promise<string> {
  const cookie = await ensureSession(park);
  const res = await fetch(url, {
    ...init,
    headers: {
      "User-Agent": USER_AGENT,
      Cookie: cookie,
      ...(init?.headers ?? {}),
    },
    redirect: "follow",
  });

  if (!res.ok) {
    throw new Error(`Reserve America request failed: ${res.status} ${res.statusText}`);
  }

  return res.text();
}

export async function fetchMatrix(
  parkId: number,
  startDate: string,
  startIdx = 0,
) {
  const park = getPark(parkId);
  if (!park) throw new Error(`Unknown parkId: ${parkId}`);

  const calDate = parseIsoDate(startDate);
  const params: Record<string, string> = {
    page: "matrix",
    calarvdate: calDate,
    contractCode: park.contractCode,
    parkId: String(park.parkId),
  };
  if (startIdx > 0) params.startIdx = String(startIdx);

  const html = await fetchWithSession(park, parkCalendarUrl(park, params));
  return parseMatrixHtml(html, park.baseUrl);
}

export async function fetchSearch(
  parkId: number,
  arrival: string,
  nights: number,
  startIdx = 0,
) {
  const park = getPark(parkId);
  if (!park) throw new Error(`Unknown parkId: ${parkId}`);

  const arrivalFormatted = parseIsoDate(arrival);
  const body = new URLSearchParams({
    contractCode: park.contractCode,
    parkId: String(park.parkId),
    siteTypeFilter: "ALL",
    submitSiteForm: "true",
    search: "site",
    campingDate: arrivalFormatted,
    lengthOfStay: String(nights),
    campingDateFlex: "",
  });

  const url = parkCampgroundUrl(park);
  const html = await fetchWithSession(park, url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  const result = parseSearchHtml(html, park.baseUrl, arrival, nights);
  await enrichSitesWithImages(
    park.staticCdn,
    park.contractCode,
    park.parkId,
    result.sites,
  );
  return {
    ...result,
    parkImageUrl: parkPhotoUrl(park.staticCdn, park.contractCode, park.parkId),
  };
}

export async function fetchSiteDetailsHtml(parkId: number, siteId: string): Promise<string> {
  const park = getPark(parkId);
  if (!park) throw new Error(`Unknown parkId: ${parkId}`);

  return fetchWithSession(park, campsiteDetailsUrl(park, siteId));
}

export async function fetchSvgFragment(
  parkId: number,
  olAction: "getCampgroundMap" | "getIcons",
): Promise<string> {
  const park = getPark(parkId);
  if (!park) throw new Error(`Unknown parkId: ${parkId}`);

  return fetchWithSession(park, svgFragmentUrl(park, olAction));
}