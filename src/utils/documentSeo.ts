import { buildAbsoluteUrl, isIndexableRoute } from './seoRoutes';

/**
 * P-2 (BR-T050) — metadata theo route, cập nhật Ở TRÌNH DUYỆT sau khi JavaScript chạy (site là SPA, một
 * `index.html` cho mọi URL; không có SSR). Trình thu thập không chạy JS chỉ thấy phần mặc định trong `index.html`.
 */

export interface RouteSeoInput {
  readonly pathname: string;
  readonly title: string;
  /** Origin tuyệt đối đã chuẩn hóa ('' = không biết → không phát canonical/og:url). */
  readonly origin: string;
  readonly base: string;
  readonly gatedGameEnabled: boolean;
}

function upsertMeta(doc: Document, attr: 'name' | 'property', key: string, content: string): void {
  let el = doc.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = doc.createElement('meta');
    el.setAttribute(attr, key);
    doc.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMeta(doc: Document, attr: 'name' | 'property', key: string): void {
  doc.head.querySelector(`meta[${attr}="${key}"]`)?.remove();
}

function setCanonical(doc: Document, href: string | null): void {
  let link = doc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (href === null) {
    link?.remove();
    return;
  }
  if (!link) {
    link = doc.createElement('link');
    link.setAttribute('rel', 'canonical');
    doc.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/**
 * Route công khai: canonical + og:url (khi biết origin) và bỏ `robots`. Route khác (không tồn tại, `/screenshots`,
 * route V2 khi V2 tắt): `robots=noindex,follow`, không canonical. Lưu ý: HTTP vẫn là 200 (SPA) — đây KHÔNG phải
 * 404 thật ở tầng hosting.
 */
export function applyRouteSeo(doc: Document, input: RouteSeoInput): void {
  upsertMeta(doc, 'property', 'og:title', input.title);
  if (doc.head.querySelector('meta[name="twitter:title"]')) upsertMeta(doc, 'name', 'twitter:title', input.title);

  if (isIndexableRoute(input.pathname, input.gatedGameEnabled)) {
    removeMeta(doc, 'name', 'robots');
    if (input.origin) {
      const url = buildAbsoluteUrl(input.origin, input.base, input.pathname);
      setCanonical(doc, url);
      upsertMeta(doc, 'property', 'og:url', url);
    } else {
      setCanonical(doc, null);
      removeMeta(doc, 'property', 'og:url');
    }
  } else {
    upsertMeta(doc, 'name', 'robots', 'noindex,follow');
    setCanonical(doc, null);
    removeMeta(doc, 'property', 'og:url');
  }
}
