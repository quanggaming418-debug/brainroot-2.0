import { useState, type CSSProperties } from 'react';
import type { Locale } from '../../i18n/I18nContext';
import { CONNECT_UI } from './connectCopy';
import { getPhoto, type CommunityCategory } from './connectData';
import { resolvePhoto } from './connectLogic';

interface ConnectPhotoFrameProps {
  readonly photoId: string;
  readonly locale: Locale;
  /** Picks the neutral illustration used whenever no cleared photo is available. */
  readonly category: CommunityCategory;
  readonly className?: string;
  readonly eager?: boolean;
}

type PhotoState = 'photo' | 'review' | 'fallback';

/** Neutral, original geometric illustrations (no AI art, no organization imagery) for cards without a cleared photo. */
function CategoryGlyph({ category }: { readonly category: CommunityCategory }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <svg viewBox="0 0 96 96" width="84" height="84" aria-hidden="true" focusable="false">
      {category === 'club' ? (
        <g {...common}>
          <path d="M48 78V44" />
          <path d="M48 52C48 38 38 30 24 30c0 14 8 22 24 22Z" />
          <path d="M48 44c0-12 8-20 24-20 0 14-8 20-24 20Z" />
          <path d="M30 78h36" />
        </g>
      ) : category === 'organization' ? (
        <g {...common}>
          <path d="M48 80V50" />
          <circle cx="48" cy="34" r="18" />
          <path d="M48 62 36 52M48 58l10-9" />
          <path d="M30 80h36" />
        </g>
      ) : (
        <g {...common}>
          <circle cx="48" cy="26" r="9" />
          <circle cx="24" cy="66" r="9" />
          <circle cx="72" cy="66" r="9" />
          <path d="M43 34 29 58M53 34l14 24M33 66h30" />
        </g>
      )}
    </svg>
  );
}

export function ConnectPhotoFrame({ photoId, locale, category, className = '', eager = false }: ConnectPhotoFrameProps) {
  const ui = CONNECT_UI[locale];
  const photo = getPhoto(photoId);
  const resolved = resolvePhoto(photo);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const showFallback = !photo || !resolved || failedSrc === resolved.src;
  const state: PhotoState = showFallback ? 'fallback' : resolved.review ? 'review' : 'photo';

  if (showFallback || !photo || !resolved) {
    return (
      <div className={`gc-photo gc-photo--fallback gc-photo--${category} ${className}`.trim()} data-photo-state="fallback">
        <CategoryGlyph category={category} />
        <span className="gc-photo__tag">{ui.illustration}</span>
      </div>
    );
  }

  const style: CSSProperties = { objectFit: photo.fit, objectPosition: photo.objectPosition };
  return (
    <div className={`gc-photo gc-photo--${photo.fit} ${className}`.trim()} data-photo-state={state}>
      <img
        src={resolved.src}
        alt={photo.alt[locale]}
        width={photo.width}
        height={photo.height}
        style={style}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onError={() => setFailedSrc(resolved.src)}
      />
    </div>
  );
}
