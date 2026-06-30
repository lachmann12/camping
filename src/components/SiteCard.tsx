'use client';

import { useState } from 'react';
import SiteDetailDialog from './SiteDetailDialog';
import type { SearchSite } from '@/lib/types';

interface SiteCardProps {
  site: SearchSite;
  parkId: number;
  parkImageUrl?: string;
}

export default function SiteCard({ site, parkId, parkImageUrl }: SiteCardProps) {
  const [imgSrc, setImgSrc] = useState(site.imageUrl ?? site.imageFallback ?? parkImageUrl);
  const [imgFailed, setImgFailed] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  const handleImgError = () => {
    if (imgSrc === site.imageUrl && site.imageFallback) {
      setImgSrc(site.imageFallback);
      return;
    }
    if (imgSrc !== parkImageUrl && parkImageUrl) {
      setImgSrc(parkImageUrl);
      return;
    }
    setImgFailed(true);
  };

  const openDialog = () => setDialogOpen(true);

  return (
    <>
      <article
        className="site-card site-card-clickable"
        onClick={openDialog}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openDialog();
          }
        }}
        role="button"
        tabIndex={0}
        aria-label={`View details for ${site.siteName}`}
      >
        <div className="site-card-media">
          {!imgFailed && imgSrc ? (
            <img
              src={imgSrc}
              alt={site.siteName}
              className="site-card-photo"
              loading="lazy"
              onError={handleImgError}
            />
          ) : site.siteTypeIcon ? (
            <div className="site-card-icon-fallback">
              <img src={site.siteTypeIcon} alt="" aria-hidden="true" />
            </div>
          ) : (
            <div className="site-card-icon-fallback site-card-no-photo">No photo</div>
          )}
          <span className="site-card-expand">View details</span>
        </div>
        <div className="site-card-body">
          <h3>{site.siteName}</h3>
          <dl>
            <div>
              <dt>Loop</dt>
              <dd>{site.loop}</dd>
            </div>
            <div>
              <dt>Type</dt>
              <dd>{site.siteType}</dd>
            </div>
            <div>
              <dt>Max people</dt>
              <dd>{site.maxPeople}</dd>
            </div>
            {site.priceFrom && (
              <div>
                <dt>From</dt>
                <dd>{site.priceFrom}</dd>
              </div>
            )}
          </dl>
          {site.bookUrl && (
            <a
              className="book-btn"
              href={site.bookUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
            >
              Book →
            </a>
          )}
        </div>
      </article>

      {dialogOpen && (
        <SiteDetailDialog
          site={site}
          parkId={parkId}
          parkImageUrl={parkImageUrl}
          onClose={() => setDialogOpen(false)}
        />
      )}
    </>
  );
}