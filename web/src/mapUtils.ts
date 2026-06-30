export const MAP_SIZE = 1000;
export const MAP_ZOOM = 280;

export function extractSvgContent(svg: string): string {
  const trimmed = svg.trim();
  const match = trimmed.match(/<svg[\s\S]*?>([\s\S]*)<\/svg>/i);
  return match ? match[1].trim() : trimmed;
}

export function highlightSiteInIcons(iconsSvg: string, siteId: string): string {
  let content = extractSvgContent(iconsSvg);
  content = content.replace(
    new RegExp(`(id="s_${siteId}_h"\\s+)visibility="hidden"`, 'i'),
    '$1visibility="visible"',
  );
  return content;
}

export function viewBoxAroundSite(x: number, y: number, size = MAP_ZOOM): string {
  const half = size / 2;
  const minX = Math.max(0, Math.min(MAP_SIZE - size, x - half));
  const minY = Math.max(0, Math.min(MAP_SIZE - size, y - half));
  return `${minX} ${minY} ${size} ${size}`;
}