import type { Locale } from '../../i18n/I18nContext';
import { publicUrl } from '../../utils/publicUrl';
import communitiesJson from './data/communities.json';
import copyJson from './data/copy.json';
import photosJson from './data/photos.json';
import storiesJson from './data/stories.json';

/**
 * Green Connect "The Green Village" data (GreenConnect-FinalDesignKit).
 * Source facts are public references only: nothing here is a partnership, a recruitment call, an event or a contact channel.
 * Photos are NOT part of the production build until each one is cleared (see `photos.json`: `allowRuntime`).
 */

export type Localized<T = string> = Readonly<Record<Locale, T>>;
export type CommunityCategory = 'club' | 'organization' | 'network';

export interface Community {
  readonly id: string;
  readonly category: CommunityCategory;
  readonly name: Localized;
  readonly location: Localized;
  readonly description: Localized;
  readonly detail: Localized;
  readonly tags: Localized<readonly string[]>;
  readonly officialUrl: string;
  readonly sourceUrls: readonly string[];
  readonly relationship: 'independent';
  readonly lastReviewedAt: string;
  readonly activityEvidenceDate: string | null;
  readonly recruitmentStatus: 'unknown';
  readonly imageId: string;
  readonly relatedCommunityIds: readonly string[];
}

export interface Story {
  readonly id: string;
  readonly communityId: string;
  readonly featured: boolean;
  /** `YYYY-MM-DD`, `YYYY-MM` or `YYYY`. */
  readonly eventDate: string;
  readonly publishedDate: string | null;
  readonly title: Localized;
  readonly summary: Localized;
  readonly sourceUrl: string;
  readonly articleUrl: string;
  readonly imageId: string;
}

export interface ConnectPhoto {
  readonly id: string;
  readonly reviewFile: string;
  readonly width: number;
  readonly height: number;
  readonly alt: Localized;
  readonly fit: 'cover' | 'contain';
  readonly objectPosition: string;
  readonly rightsStatus: string;
  /** Only `true` after the team confirms this exact photo (source, credit, permission). Never flipped by code. */
  readonly allowRuntime: boolean;
  readonly runtimePath: string | null;
  readonly exactPhotoSourceUrl: string | null;
  readonly credit: string | null;
}

export interface ConnectGroupCopy {
  readonly id: CommunityCategory;
  readonly title: Localized;
  readonly description: Localized;
}

export interface ConnectCopyData {
  readonly hero: {
    readonly eyebrow: string;
    readonly title: string;
    readonly subtitle: Localized;
    readonly description: Localized;
  };
  readonly groups: readonly ConnectGroupCopy[];
  readonly directoryTitle: Localized;
  readonly storiesTitle: Localized;
  readonly disclaimer: Localized;
  readonly sourceLabel: Localized;
  readonly officialLabel: Localized;
  readonly noResults: Localized;
  readonly all: Localized;
  readonly search: Localized;
}

export const COMMUNITIES = communitiesJson as unknown as readonly Community[];
export const STORIES = storiesJson as unknown as readonly Story[];
export const PHOTOS = photosJson as unknown as readonly ConnectPhoto[];
export const CONNECT_COPY = copyJson as unknown as ConnectCopyData;

export const CATEGORIES: readonly CommunityCategory[] = ['club', 'organization', 'network'];

export const CONNECT_ASSETS = {
  hero: publicUrl('/assets/green-connect/background/green-village.webp'),
  /** Shared with Green Quest / Green Learn (already approved mascot art; native 384×384, shown smaller). */
  brainie: publicUrl('/assets/green-quest/mascots/brainie-excited.webp'),
  rootie: publicUrl('/assets/green-quest/mascots/rootie-excited.webp'),
} as const;

export function getPhoto(id: string): ConnectPhoto | undefined {
  return PHOTOS.find((p) => p.id === id);
}

export function getCommunity(id: string): Community | undefined {
  return COMMUNITIES.find((c) => c.id === id);
}

/** Collects every data-integrity problem (empty array = valid). Used by tests and, in dev, by the page. */
export function validateConnectData(): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  const httpsOnly = (label: string, url: string) => {
    if (!/^https:\/\//.test(url)) problems.push(`${label}: URL must be https (${url})`);
  };
  for (const c of COMMUNITIES) {
    if (ids.has(c.id)) problems.push(`duplicate community id ${c.id}`);
    ids.add(c.id);
    if (!CATEGORIES.includes(c.category)) problems.push(`${c.id}: unknown category`);
    for (const l of ['vi', 'en'] as const) {
      if (!c.name[l] || !c.description[l] || !c.detail[l] || !c.location[l]) problems.push(`${c.id}: missing ${l} text`);
      if (c.tags[l].length === 0) problems.push(`${c.id}: missing ${l} tags`);
    }
    if (c.tags.vi.length !== c.tags.en.length) problems.push(`${c.id}: tag count differs between locales`);
    httpsOnly(`${c.id}.officialUrl`, c.officialUrl);
    if (c.sourceUrls.length === 0) problems.push(`${c.id}: no source URL`);
    c.sourceUrls.forEach((u) => httpsOnly(`${c.id}.sourceUrls`, u));
    if (c.relationship !== 'independent') problems.push(`${c.id}: relationship must be independent`);
    if (!getPhoto(c.imageId)) problems.push(`${c.id}: unknown image ${c.imageId}`);
  }
  if (COMMUNITIES.length !== 7) problems.push(`expected 7 communities, found ${COMMUNITIES.length}`);
  // Live & Learn operates the Green Generation Network: one merged record, never two.
  if (COMMUNITIES.some((c) => c.id === 'the-he-xanh' || c.id === 'thx')) problems.push('Live & Learn and Green Generation Network must stay merged');
  const counts = CATEGORIES.map((cat) => COMMUNITIES.filter((c) => c.category === cat).length);
  if (counts.join('-') !== '3-3-1') problems.push(`expected 3-3-1 grouping, found ${counts.join('-')}`);
  for (const s of STORIES) {
    if (!getCommunity(s.communityId)) problems.push(`${s.id}: unknown community ${s.communityId}`);
    if (!getPhoto(s.imageId)) problems.push(`${s.id}: unknown image ${s.imageId}`);
    if (!/^\d{4}(-\d{2}(-\d{2})?)?$/.test(s.eventDate)) problems.push(`${s.id}: bad eventDate ${s.eventDate}`);
    httpsOnly(`${s.id}.sourceUrl`, s.sourceUrl);
    for (const l of ['vi', 'en'] as const) if (!s.title[l] || !s.summary[l]) problems.push(`${s.id}: missing ${l} text`);
  }
  if (STORIES.length !== 3 || STORIES.filter((s) => s.featured).length !== 1) problems.push('expected 3 stories with exactly 1 featured');
  for (const p of PHOTOS) {
    if (p.allowRuntime && (!p.runtimePath || !p.exactPhotoSourceUrl || !p.credit || p.rightsStatus === 'unverified')) {
      problems.push(`${p.id}: allowRuntime needs runtimePath, exactPhotoSourceUrl, credit and a verified rightsStatus`);
    }
    if (!p.alt.vi || !p.alt.en) problems.push(`${p.id}: missing alt text`);
  }
  return problems;
}
