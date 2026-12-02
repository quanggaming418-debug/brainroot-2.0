import type { Locale } from '../../i18n/I18nContext';
import { publicUrl } from '../../utils/publicUrl';
import { CATEGORIES, type Community, type CommunityCategory, type ConnectPhoto } from './connectData';

export type CategoryFilter = 'all' | CommunityCategory;

/** Accent-, case- and đ-insensitive form used for search. */
export function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Searches both languages, so a name typed in one language still finds the card after switching. */
function haystack(c: Community): string {
  return normalizeSearch(
    [c.name.vi, c.name.en, c.description.vi, c.description.en, c.location.vi, c.location.en, ...c.tags.vi, ...c.tags.en].join(' '),
  );
}

export function filterCommunities(
  list: readonly Community[],
  filter: CategoryFilter,
  query: string,
): Community[] {
  const q = normalizeSearch(query);
  return list.filter((c) => (filter === 'all' || c.category === filter) && (q === '' || haystack(c).includes(q)));
}

export function categoryCount(list: readonly Community[], filter: CategoryFilter): number {
  return filter === 'all' ? list.length : list.filter((c) => c.category === filter).length;
}

export function groupByCategory(list: readonly Community[]): { id: CommunityCategory; items: Community[] }[] {
  return CATEGORIES.map((id) => ({ id, items: list.filter((c) => c.category === id) })).filter((g) => g.items.length > 0);
}

/** `2026-07-24` → "24/07/2026" / "Jul 24, 2026"; `2022-08` → "08/2022"; `2023` → "2023". Locale-aware, timezone-proof. */
export function formatEventDate(value: string, locale: Locale): string {
  const [y, m, d] = value.split('-').map(Number);
  const tag = locale === 'vi' ? 'vi-VN' : 'en-US';
  if (!m) return String(y);
  if (!d) return locale === 'vi' ? `${String(m).padStart(2, '0')}/${y}` : new Intl.DateTimeFormat(tag, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1)));
  return new Intl.DateTimeFormat(tag, locale === 'vi' ? { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' } : { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)));
}

/**
 * Review photos (user-supplied, rights unverified) are served only by the Vite dev server from the git-ignored kit folder.
 * `import.meta.env.DEV` is false in every build, so production never references or contains them.
 */
export function reviewPhotosEnabled(): boolean {
  return import.meta.env?.DEV === true && import.meta.env?.VITE_CONNECT_REVIEW_PHOTOS !== '0';
}

export interface ResolvedPhoto {
  readonly src: string;
  /** True for the dev-only review copy: the UI labels it as pending rights confirmation. */
  readonly review: boolean;
}

export function resolvePhoto(photo: ConnectPhoto | undefined): ResolvedPhoto | null {
  if (!photo) return null;
  if (photo.allowRuntime && photo.runtimePath) {
    return { src: publicUrl(`/${photo.runtimePath.replace(/^\/+/, '')}` as `/${string}`), review: false };
  }
  if (reviewPhotosEnabled()) return { src: publicUrl(`/__connect-review/${photo.reviewFile}`), review: true };
  return null;
}
