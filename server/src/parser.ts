import * as cheerio from "cheerio";

export interface AvailabilitySlot {
  siteId: string;
  siteName: string;
  date: string;
  dateLabel: string;
  lengthOfStay: number;
  bookUrl: string;
}

export interface SiteAvailability {
  siteId: string;
  siteName: string;
  loop: string;
  siteType: string;
  maxPeople: string;
  slots: AvailabilitySlot[];
}

export interface MatrixResult {
  availableCount: number;
  totalCount: number;
  pageFrom: number;
  pageTo: number;
  sites: SiteAvailability[];
}

export interface SearchSite {
  siteId: string;
  siteName: string;
  loop: string;
  siteType: string;
  maxPeople: string;
  status: "available" | "unavailable";
  bookUrl?: string;
  priceFrom?: string;
  siteTypeIcon?: string;
  imageUrl?: string;
  imageFallback?: string;
}

export interface SearchResult {
  availableCount: number;
  totalCount: number;
  pageFrom: number;
  pageTo: number;
  arrival: string;
  nights: number;
  sites: SearchSite[];
}

function parseSummary(html: string): { available: number; total: number } | null {
  const match = html.match(/(\d+)\s+site\(s\)\s+available\s+out\s+of\s+(\d+)/i);
  if (!match) return null;
  return { available: Number(match[1]), total: Number(match[2]) };
}

function parsePageRange(html: string): { from: number; to: number; total: number } {
  const from = Number(html.match(/id='resultfrom(?:_dr)?_top'>(\d+)/)?.[1] ?? 1);
  const to = Number(html.match(/id='resultto(?:_dr)?_top'>(\d+)/)?.[1] ?? 25);
  const total = Number(html.match(/id='resulttotal(?:_dr)?_top'>(\d+)/)?.[1] ?? 0);
  return { from, to, total };
}

function decodeHtml(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export function parseMatrixHtml(html: string, baseUrl: string): MatrixResult {
  const $ = cheerio.load(html);
  const summary = parseSummary(html);
  const page = parsePageRange(html);

  const sitesById = new Map<string, SiteAvailability>();

  $("#daterangediv .br, #csitecalendar .br").each((_, row) => {
    const $row = $(row);
    if ($row.hasClass("hdr")) return;

    const siteLink = $row.find(".siteListLabel a, .td.sn .siteListLabel a").first();
    const ariaLabel = siteLink.attr("aria-label") ?? "";
    const siteName = siteLink.text().trim() || ariaLabel.replace(/^Site:\s*/, "").replace(/\s*\(\d+\)$/, "");
    const siteId =
      siteLink.attr("href")?.match(/siteId=(\d+)/)?.[1] ??
      $row.find("[id^='avail_']").first().attr("id")?.match(/avail_(\d+)_/)?.[1];

    if (!siteId) return;

    if (!sitesById.has(siteId)) {
      const tds = $row.children(".td");
      sitesById.set(siteId, {
        siteId,
        siteName: siteName.trim(),
        loop: tds.eq(1).text().trim(),
        siteType: tds.eq(2).text().trim(),
        maxPeople: tds.eq(3).text().trim(),
        slots: [],
      });
    }

    const site = sitesById.get(siteId)!;

    $row.find("a.avail").each((_, el) => {
      const $el = $(el);
      const label = $el.attr("aria-label") ?? "";
      const dateLabel = label.match(/on\s+(.+)$/)?.[1]?.trim() ?? "";
      const href = decodeHtml($el.attr("href") ?? "");
      const date = href.match(/arvdate=([^&]+)/)?.[1] ?? dateLabel;
      const los = Number(href.match(/lengthOfStay=(\d+)/)?.[1] ?? 1);

      site.slots.push({
        siteId,
        siteName: site.siteName,
        date,
        dateLabel,
        lengthOfStay: los,
        bookUrl: href.startsWith("http") ? href : `${baseUrl}${href}`,
      });
    });
  });

  // Fallback: regex parse if cheerio structure differs
  if (sitesById.size === 0) {
    const regex =
      /id='avail_(\d+)_\d+'[^>]*aria-label='A for ([^']+) on ([^']+)'[^>]*href='([^']+)'/g;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(html)) !== null) {
      const [, siteId, name, dateLabel, hrefRaw] = m;
      const href = decodeHtml(hrefRaw);
      if (!sitesById.has(siteId)) {
        sitesById.set(siteId, {
          siteId,
          siteName: name.trim(),
          loop: "",
          siteType: "",
          maxPeople: "",
          slots: [],
        });
      }
      sitesById.get(siteId)!.slots.push({
        siteId,
        siteName: name.trim(),
        date: href.match(/arvdate=([^&]+)/)?.[1] ?? dateLabel,
        dateLabel,
        lengthOfStay: Number(href.match(/lengthOfStay=(\d+)/)?.[1] ?? 1),
        bookUrl: href.startsWith("http") ? href : `${baseUrl}${href}`,
      });
    }
  }

  return {
    availableCount: summary?.available ?? 0,
    totalCount: summary?.total ?? page.total,
    pageFrom: page.from,
    pageTo: page.to,
    sites: [...sitesById.values()].sort((a, b) => a.siteName.localeCompare(b.siteName, undefined, { numeric: true })),
  };
}

export function parseSearchHtml(
  html: string,
  baseUrl: string,
  arrival: string,
  nights: number,
): SearchResult {
  const $ = cheerio.load(html);
  const summary = parseSummary(html);
  const page = parsePageRange(html);
  const sites: SearchSite[] = [];

  $("#shoppingitems .br, #sitelistdiv .br").each((_, row) => {
    const $row = $(row);
    if ($row.hasClass("hdr")) return;

    const siteLink = $row.find(".siteListLabel a").first();
    const siteId = siteLink.attr("href")?.match(/siteId=(\d+)/)?.[1];
    if (!siteId) return;

    const ariaLabel = siteLink.attr("aria-label") ?? "";
    const siteName =
      siteLink.text().trim() || ariaLabel.replace(/^Site:\s*/, "").replace(/\s*\(\d+\)$/, "");

    const tds = $row.children(".td");
    const statusCell = $row.find(`[class*='sitescompareselectorbtn${siteId}']`).text().toLowerCase();
    const isAvailable = statusCell.includes("available") && !statusCell.includes("not available");

    const bookLink = $row.find(`[class*='sitescompareselectorbtn${siteId}'] a.book`).attr("href");
    const priceFrom = $row.find(".pricingInSearch .notranslate").text().trim() || undefined;
    const typeIcon = $row.find(`[id^='maplinkicon_${siteId}_'] img`).attr("src") ?? undefined;

    sites.push({
      siteId,
      siteName: siteName.trim(),
      loop: tds.eq(1).text().trim(),
      siteType: tds.eq(2).text().trim(),
      maxPeople: tds.eq(3).text().trim(),
      status: isAvailable ? "available" : "unavailable",
      bookUrl: bookLink
        ? decodeHtml(bookLink).startsWith("http")
          ? decodeHtml(bookLink)
          : `${baseUrl}${decodeHtml(bookLink)}`
        : undefined,
      priceFrom,
      siteTypeIcon: typeIcon ? decodeHtml(typeIcon) : undefined,
    });
  });

  return {
    availableCount: summary?.available ?? sites.filter((s) => s.status === "available").length,
    totalCount: summary?.total ?? page.total,
    pageFrom: page.from,
    pageTo: page.to,
    arrival,
    nights,
    sites,
  };
}