'use client';

import { useMemo } from 'react';
import {
  MAP_SIZE,
  extractSvgContent,
  highlightSiteInIcons,
  viewBoxAroundSite,
} from '@/lib/mapUtils';
import type { SiteMapPosition } from '@/lib/types';

interface CampgroundMapProps {
  base: string;
  icons: string;
  siteId: string;
  mapPosition: SiteMapPosition | null;
}

export default function CampgroundMap({
  base,
  icons,
  siteId,
  mapPosition,
}: CampgroundMapProps) {
  const baseContent = useMemo(() => extractSvgContent(base), [base]);
  const iconsContent = useMemo(
    () => highlightSiteInIcons(icons, siteId),
    [icons, siteId],
  );

  const viewBox = mapPosition
    ? viewBoxAroundSite(mapPosition.x, mapPosition.y)
    : `0 0 ${MAP_SIZE} ${MAP_SIZE}`;

  return (
    <svg
      className="campground-map-svg"
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Campground map with selected site highlighted"
    >
      <style>{`
        .iconSite { fill: #ffffff; }
        .avail, .availUnknown { fill: #163154; }
        .notAvail { fill: #bda175; }
        .iconsitename { fill: #ffffff; font-size: 50%; }
        .iconAmenity, #Default { fill: #ffffff; }
        .shapeAmenity { fill: #d4d0c4; stroke: #604e30; stroke-width: 1; }
      `}</style>
      <g className="map-base-layer" dangerouslySetInnerHTML={{ __html: baseContent }} />
      <g className="map-icons-layer" dangerouslySetInnerHTML={{ __html: iconsContent }} />
    </svg>
  );
}