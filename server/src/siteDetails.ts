import * as cheerio from "cheerio";
import { sitePhotoUrl } from "./images.js";
import { campsiteDetailsUrl, getPark } from "./parks.js";
import { fetchSiteDetailsHtml, fetchSvgFragment } from "./reserveAmerica.js";

export interface SitePhoto {
  thumbUrl: string;
  largeUrl: string;
  alt?: string;
}

export interface SiteMapPosition {
  x: number;
  y: number;
}

export interface SiteDetails {
  siteId: string;
  siteName: string;
  loop: string;
  siteType: string;
  photos: SitePhoto[];
  mapPosition: SiteMapPosition | null;
  latitude: number | null;
  longitude: number | null;
  attributes: Record<string, string>;
  detailUrl: string;
}

const detailsCache = new Map<string, { data: SiteDetails; createdAt: number }>();
const DETAILS_TTL_MS = 10 * 60 * 1000;

const mapCache = new Map<number, { base: string; icons: string; createdAt: number }>();
const MAP_TTL_MS = 30 * 60 * 1000;

function decodeHtml(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function normalizeSvg(svg: string): string {
  return svg
    .replace(/<!DOCTYPE[\s\S]*?]>/i, "")
    .replace(/<\?xml[^?]*\?>/i, "")
    .replace(/xmlns="&ns_svg;"/g, 'xmlns="http://www.w3.org/2000/svg"')
    .replace(/xmlns:xlink="&ns_xlink;"/g, 'xmlns:xlink="http://www.w3.org/1999/xlink"')
    .trim();
}

function photoFromSrc(src: string, alt?: string): SitePhoto | null {
  const decoded = decodeHtml(src);
  if (!decoded || decoded.includes("{pht}")) return null;

  const thumbUrl = decoded;
  const largeUrl = decoded.replace(/180x120/, "540x360");
  return { thumbUrl, largeUrl, alt: alt?.trim() || undefined };
}

export function parseSiteDetailsHtml(
  html: string,
  parkId: number,
  siteId: string,
  iconsSvg?: string,
): SiteDetails {
  const park = getPark(parkId);
  if (!park) throw new Error(`Unknown parkId: ${parkId}`);

  const $ = cheerio.load(html);

  const siteTileEl = $(".siteTile").first().clone();
  siteTileEl.find(".callToActionFavBtn, .favcta").remove();
  const siteTile = siteTileEl
    .text()
    .replace(/Site, Loop:\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();
  const commaIdx = siteTile.indexOf(",");
  const siteName = commaIdx >= 0 ? siteTile.slice(0, commaIdx).trim() : siteTile;
  const loop = commaIdx >= 0 ? siteTile.slice(commaIdx + 1).trim() : "";

  const siteType = $(".sitetype").first().text().replace(/Type:\s*/i, "").trim();

  const latitude = Number(
    $('meta[property="place:location:latitude"]').attr("content") ?? "",
  );
  const longitude = Number(
    $('meta[property="place:location:longitude"]').attr("content") ?? "",
  );

  const photos: SitePhoto[] = [];
  const seen = new Set<string>();

  const addPhoto = (src: string | undefined, alt?: string) => {
    if (!src) return;
    const photo = photoFromSrc(src, alt);
    if (!photo || seen.has(photo.largeUrl)) return;
    seen.add(photo.largeUrl);
    photos.push(photo);
  };

  $("#samplpics img, .carousel-inner img").each((_, el) => {
    addPhoto($(el).attr("src"), $(el).attr("alt") ?? $(el).attr("title") ?? undefined);
  });

  if (photos.length === 0) {
    const fallback = sitePhotoUrl(park.staticCdn, park.contractCode, park.parkId, siteId);
    photos.push({
      thumbUrl: sitePhotoUrl(park.staticCdn, park.contractCode, park.parkId, siteId, "180x120"),
      largeUrl: fallback,
    });
  }

  const attributes: Record<string, string> = {};
  $(".siteattrscol ul.detail li").each((_, el) => {
    const text = $(el).text().replace(/\s+/g, " ").trim();
    const match = text.match(/^(.+?):\s*(.+)$/);
    if (match) {
      attributes[match[1].trim()] = match[2].trim();
    }
  });

  let mapPosition: SiteMapPosition | null = null;
  if (iconsSvg) {
    const onclickMatch = iconsSvg.match(
      new RegExp(
        `selectSiteOnOLMap\\('s_${siteId}',([\\d.]+),([\\d.]+)\\)`,
      ),
    );
    if (onclickMatch) {
      mapPosition = { x: Number(onclickMatch[1]), y: Number(onclickMatch[2]) };
    } else {
      const transformMatch = iconsSvg.match(
        new RegExp(
          `id="s_${siteId}"[^>]*transform="translate\\(([\\d.]+),([\\d.]+)\\)`,
        ),
      );
      if (transformMatch) {
        mapPosition = { x: Number(transformMatch[1]), y: Number(transformMatch[2]) };
      }
    }
  }

  return {
    siteId,
    siteName: siteName || siteTile,
    loop,
    siteType,
    photos,
    mapPosition,
    latitude: Number.isFinite(latitude) ? latitude : null,
    longitude: Number.isFinite(longitude) ? longitude : null,
    attributes,
    detailUrl: campsiteDetailsUrl(park, siteId),
  };
}

export function extractMapPosition(iconsSvg: string, siteId: string): SiteMapPosition | null {
  const onclickMatch = iconsSvg.match(
    new RegExp(`selectSiteOnOLMap\\('s_${siteId}',([\\d.]+),([\\d.]+)\\)`),
  );
  if (onclickMatch) {
    return { x: Number(onclickMatch[1]), y: Number(onclickMatch[2]) };
  }
  const transformMatch = iconsSvg.match(
    new RegExp(`id="s_${siteId}"[^>]*transform="translate\\(([\\d.]+),([\\d.]+)\\)`),
  );
  if (transformMatch) {
    return { x: Number(transformMatch[1]), y: Number(transformMatch[2]) };
  }
  return null;
}

export async function getCampgroundMapSvgs(parkId: number): Promise<{ base: string; icons: string }> {
  const cached = mapCache.get(parkId);
  if (cached && Date.now() - cached.createdAt < MAP_TTL_MS) {
    return { base: cached.base, icons: cached.icons };
  }

  const [baseRaw, iconsRaw] = await Promise.all([
    fetchSvgFragment(parkId, "getCampgroundMap"),
    fetchSvgFragment(parkId, "getIcons"),
  ]);

  const data = { base: normalizeSvg(baseRaw), icons: iconsRaw.trim(), createdAt: Date.now() };
  mapCache.set(parkId, data);
  return { base: data.base, icons: data.icons };
}

export async function fetchSiteDetails(parkId: number, siteId: string): Promise<SiteDetails> {
  const cacheKey = `${parkId}:${siteId}`;
  const cached = detailsCache.get(cacheKey);
  if (cached && Date.now() - cached.createdAt < DETAILS_TTL_MS) {
    return cached.data;
  }

  const [html, mapSvgs] = await Promise.all([
    fetchSiteDetailsHtml(parkId, siteId),
    getCampgroundMapSvgs(parkId).catch(() => null),
  ]);

  const data = parseSiteDetailsHtml(html, parkId, siteId, mapSvgs?.icons);
  detailsCache.set(cacheKey, { data, createdAt: Date.now() });
  return data;
}