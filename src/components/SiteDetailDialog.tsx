'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import CampgroundMap from './CampgroundMap';
import { fetchParkMap, fetchSiteDetails } from '@/lib/api';
import type { SearchSite, SiteDetails, SiteMapSvg } from '@/lib/types';

interface SiteDetailDialogProps {
  site: SearchSite;
  parkId: number;
  parkImageUrl?: string;
  onClose: () => void;
}

const mapCache = new Map<number, SiteMapSvg>();

export default function SiteDetailDialog({
  site,
  parkId,
  parkImageUrl,
  onClose,
}: SiteDetailDialogProps) {
  const [details, setDetails] = useState<SiteDetails | null>(null);
  const [mapSvgs, setMapSvgs] = useState<SiteMapSvg | null>(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const photos = useMemo(() => {
    if (details?.photos.length) return details.photos;
    const fallback = site.imageUrl ?? site.imageFallback ?? parkImageUrl;
    if (!fallback) return [];
    return [{ thumbUrl: fallback, largeUrl: fallback }];
  }, [details, site.imageUrl, site.imageFallback, parkImageUrl]);

  useEffect(() => {
    setPhotoIndex(0);
    setLoading(true);
    setError(null);

    const cachedMap = mapCache.get(parkId);
    if (cachedMap) setMapSvgs(cachedMap);

    const mapPromise = cachedMap
      ? Promise.resolve(cachedMap)
      : fetchParkMap(parkId).then((mapData) => {
          mapCache.set(parkId, mapData);
          return mapData;
        });

    mapPromise.then(setMapSvgs).catch(() => setMapSvgs(null));

    fetchSiteDetails(parkId, site.siteId)
      .then(setDetails)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load site details'))
      .finally(() => setLoading(false));
  }, [parkId, site.siteId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && photos.length > 1) {
        setPhotoIndex((i) => (i - 1 + photos.length) % photos.length);
      }
      if (e.key === 'ArrowRight' && photos.length > 1) {
        setPhotoIndex((i) => (i + 1) % photos.length);
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose, photos.length]);

  const mapPosition = details?.mapPosition ?? null;

  const mapsLink =
    details?.latitude != null && details?.longitude != null
      ? `https://www.google.com/maps?q=${details.latitude},${details.longitude}`
      : null;

  const handleBackdrop = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) onClose();
    },
    [onClose],
  );

  const displayName = details?.siteName ?? site.siteName;
  const displayLoop = details?.loop ?? site.loop;

  return (
    <div className="site-dialog-backdrop" onClick={handleBackdrop} role="presentation">
      <div
        ref={dialogRef}
        className="site-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="site-dialog-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="site-dialog-close" onClick={onClose} aria-label="Close">
          ×
        </button>

        {loading && <p className="site-dialog-loading">Loading site details…</p>}
        {error && <p className="site-dialog-error">{error}</p>}

        {!loading && (
          <div className="site-dialog-layout">
            <section className="site-dialog-gallery">
              <div className="site-dialog-main-photo">
                {photos.length > 0 ? (
                  <img
                    src={photos[photoIndex].largeUrl}
                    alt={photos[photoIndex].alt ?? displayName}
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (img.src !== photos[photoIndex].thumbUrl) {
                        img.src = photos[photoIndex].thumbUrl;
                      } else if (parkImageUrl && img.src !== parkImageUrl) {
                        img.src = parkImageUrl;
                      }
                    }}
                  />
                ) : (
                  <div className="site-dialog-no-photo">No photo available</div>
                )}
                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="gallery-nav gallery-prev"
                      onClick={() =>
                        setPhotoIndex((i) => (i - 1 + photos.length) % photos.length)
                      }
                      aria-label="Previous photo"
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      className="gallery-nav gallery-next"
                      onClick={() => setPhotoIndex((i) => (i + 1) % photos.length)}
                      aria-label="Next photo"
                    >
                      ›
                    </button>
                    <span className="gallery-counter">
                      {photoIndex + 1} / {photos.length}
                    </span>
                  </>
                )}
              </div>
              {photos.length > 1 && (
                <div className="site-dialog-thumbs">
                  {photos.map((photo, i) => (
                    <button
                      key={photo.largeUrl}
                      type="button"
                      className={`thumb-btn ${i === photoIndex ? 'active' : ''}`}
                      onClick={() => setPhotoIndex(i)}
                      aria-label={`Photo ${i + 1}`}
                    >
                      <img src={photo.thumbUrl} alt="" />
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="site-dialog-info">
              <h2 id="site-dialog-title">{displayName}</h2>
              <p className="site-dialog-meta">
                {displayLoop && <span>Loop {displayLoop}</span>}
                {(details?.siteType ?? site.siteType) && (
                  <span>{details?.siteType ?? site.siteType}</span>
                )}
                {site.maxPeople && <span>Up to {site.maxPeople} people</span>}
                {site.priceFrom && <span>From {site.priceFrom}</span>}
              </p>

              <div className="site-dialog-map-section">
                <h3>Campground map</h3>
                <div className="site-dialog-map">
                  {mapSvgs ? (
                    <CampgroundMap
                      base={mapSvgs.base}
                      icons={mapSvgs.icons}
                      siteId={site.siteId}
                      mapPosition={mapPosition}
                    />
                  ) : (
                    <p className="muted">Map unavailable</p>
                  )}
                </div>
                {mapPosition && (
                  <p className="map-hint">
                    Yellow highlight shows your site, matching the Reserve America campground map.
                  </p>
                )}
                {mapsLink && (
                  <a className="maps-link" href={mapsLink} target="_blank" rel="noreferrer">
                    View park on Google Maps →
                  </a>
                )}
              </div>

              {details && Object.keys(details.attributes).length > 0 && (
                <dl className="site-dialog-attrs">
                  {Object.entries(details.attributes)
                    .slice(0, 8)
                    .map(([key, value]) => (
                      <div key={key}>
                        <dt>{key}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                </dl>
              )}

              <div className="site-dialog-actions">
                {site.bookUrl && (
                  <a className="book-btn" href={site.bookUrl} target="_blank" rel="noreferrer">
                    Book this site →
                  </a>
                )}
                {details?.detailUrl && (
                  <a
                    className="detail-link"
                    href={details.detailUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View on Reserve America
                  </a>
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}