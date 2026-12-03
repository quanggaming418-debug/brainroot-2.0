/**
 * P-2 (BR-T050) — danh sách route công khai cho SEO kỹ thuật. Module THUẦN (không dùng import.meta/DOM) để vừa
 * chạy trong trình duyệt (canonical/robots theo route) vừa được `vite.config.ts` dùng khi sinh sitemap.xml/robots.txt.
 *
 * Nguyên tắc: sitemap chỉ liệt kê route CÓ nội dung công khai trong chính bản build đó. Route chơi Ô ăn quan xanh V2
 * chỉ có khi V2 bật (DEMO/FULL); `/screenshots` là thư viện ảnh nội bộ nên không vào sitemap.
 */

export const DEFAULT_SITE_ORIGIN = 'https://brainroot-55i.pages.dev';

/** Route công khai luôn có trong mọi bản build, theo thứ tự điều hướng. */
export const INDEXABLE_ROUTES: readonly string[] = [
  '/',
  '/games',
  '/games/fact-act/play',
  '/quest',
  '/learn',
  '/connect',
  '/about',
];

export const OQV2_PLAY_ROUTE = '/games/o-an-quan-xanh/play';

/** Route có thật trong app nhưng KHÔNG được lập chỉ mục. */
export const NOINDEX_ROUTES: readonly string[] = ['/screenshots'];

export function getIndexableRoutes(oqv2Enabled: boolean): readonly string[] {
  return oqv2Enabled ? [...INDEXABLE_ROUTES, OQV2_PLAY_ROUTE] : INDEXABLE_ROUTES;
}

function normalize(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  return pathname.replace(/\/+$/, '') || '/';
}

export function isIndexableRoute(pathname: string, oqv2Enabled: boolean): boolean {
  return getIndexableRoutes(oqv2Enabled).includes(normalize(pathname));
}

/** Chuẩn hóa origin: chỉ nhận https://host[:port] (không đường dẫn); trả '' nếu không hợp lệ. */
export function sanitizeOrigin(value: string | undefined): string {
  if (!value) return '';
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.pathname.replace(/\/+$/, '') !== '' || url.search || url.hash) return '';
    return url.origin;
  } catch {
    return '';
  }
}

/**
 * Origin tuyệt đối của site cho canonical/og:image/sitemap. Thứ tự: `VITE_SITE_URL` (nếu hợp lệ) →
 * mặc định Cloudflare Pages production khi build trên Cloudflare (`CF_PAGES=1`) → '' (không phát thẻ tuyệt đối).
 */
export function resolveSiteOrigin(env: Readonly<Record<string, string | undefined>>): string {
  const explicit = sanitizeOrigin(env.VITE_SITE_URL);
  if (explicit) return explicit;
  if (env.VITE_SITE_URL) return ''; // đặt nhưng sai định dạng: không đoán, không phát thẻ tuyệt đối
  return env.CF_PAGES === '1' ? DEFAULT_SITE_ORIGIN : '';
}

/** URL tuyệt đối của một route, tính cả base path (`/` hoặc `/brainroot-2.0/`). */
export function buildAbsoluteUrl(origin: string, base: string, pathname: string): string {
  const cleanBase = base.endsWith('/') ? base.slice(0, -1) : base;
  const path = normalize(pathname);
  return path === '/' ? `${origin}${cleanBase}/` : `${origin}${cleanBase}${path}`;
}

function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function renderSitemapXml(origin: string, base: string, routes: readonly string[]): string {
  const urls = routes.map((route) => `  <url><loc>${escapeXml(buildAbsoluteUrl(origin, base, route))}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

/**
 * robots.txt: cho phép thu thập toàn site trừ thư viện ảnh `/screenshots*` (khớp tiền tố nên gồm cả
 * `/screenshots-16-9/`). Dòng `Sitemap:` chỉ có khi biết origin tuyệt đối.
 */
export function renderRobotsTxt(origin: string, base: string): string {
  const cleanBase = base.endsWith('/') ? base.slice(0, -1) : base;
  const lines = ['User-agent: *', 'Allow: /', `Disallow: ${cleanBase}/screenshots`];
  if (origin) lines.push('', `Sitemap: ${origin}${cleanBase}/sitemap.xml`);
  return `${lines.join('\n')}\n`;
}
