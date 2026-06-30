const imageCache = new Map<string, string>();

async function exists(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: "HEAD" });
    return res.ok;
  } catch {
    return false;
  }
}

export function sitePhotoUrl(
  staticCdn: string,
  contractCode: string,
  parkId: number,
  siteId: string,
  size = "540x360",
): string {
  return `${staticCdn}/webphotos/${contractCode}/pid${parkId}/sid${siteId}/0/${size}.jpg`;
}

export function parkPhotoUrl(
  staticCdn: string,
  contractCode: string,
  parkId: number,
  size = "540x360",
): string {
  return `${staticCdn}/webphotos/${contractCode}/pid${parkId}/0/${size}.jpg`;
}

export async function resolveSiteImageUrl(
  staticCdn: string,
  contractCode: string,
  parkId: number,
  siteId: string,
): Promise<string> {
  const cacheKey = `${contractCode}:${parkId}:${siteId}`;
  const cached = imageCache.get(cacheKey);
  if (cached) return cached;

  const siteUrl = sitePhotoUrl(staticCdn, contractCode, parkId, siteId);
  const parkUrl = parkPhotoUrl(staticCdn, contractCode, parkId);

  const url = (await exists(siteUrl)) ? siteUrl : parkUrl;
  imageCache.set(cacheKey, url);
  return url;
}

export async function enrichSitesWithImages<
  T extends { siteId: string; status: string; imageUrl?: string; imageFallback?: string },
>(
  staticCdn: string,
  contractCode: string,
  parkId: number,
  sites: T[],
  concurrency = 6,
): Promise<T[]> {
  const targets = sites.filter((s) => s.status === "available");
  const parkFallback = parkPhotoUrl(staticCdn, contractCode, parkId);
  let index = 0;

  async function worker() {
    while (index < targets.length) {
      const i = index++;
      const site = targets[i];
      site.imageFallback = parkFallback;
      site.imageUrl = await resolveSiteImageUrl(staticCdn, contractCode, parkId, site.siteId);
    }
  }

  const workers = Math.min(concurrency, targets.length);
  if (workers > 0) {
    await Promise.all(Array.from({ length: workers }, () => worker()));
  }

  return sites;
}