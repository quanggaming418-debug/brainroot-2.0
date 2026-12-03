import { createHash } from 'node:crypto';

/**
 * P-2 (BR-T050) — chính sách header bảo mật cho Cloudflare Pages (tệp `_headers` trong dist/).
 * Được sinh lúc build để băm (hash) khối `<style>` nội tuyến của chế độ desktop-only chính xác theo cấu hình,
 * thay vì mở `'unsafe-inline'` cho toàn bộ style. Plugin ở vite.config.ts phát tệp này.
 *
 * TRẠNG THÁI: chuẩn bị trong repo và kiểm chứng cục bộ (máy chủ tĩnh mô phỏng header + trình duyệt thật).
 * CHƯA kiểm chứng trên hosting thật: Cloudflare Pages chỉ áp `_headers` cho phản hồi tài nguyên tĩnh của chính nó
 * và cần xác nhận lại trên bản Preview của Cloudflare trước khi gộp vào `main` (xem P2 report, mục 10).
 */

export function cspHash(text: string): string {
  return `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`;
}

export interface CspOptions {
  /** Băm `'sha256-…'` của các khối `<style>` nội tuyến hợp lệ do build tự sinh. */
  readonly inlineStyleHashes: readonly string[];
}

/**
 * P-3 (BR-T051): phông Be Vietnam Pro được tự host (/assets/fonts/) nên KHÔNG còn nguồn ngoài nào được cho phép
 * (đã bỏ fonts.googleapis.com và fonts.gstatic.com — thu hẹp, không nới). Không `unsafe-eval`, không ký tự đại diện, không `unsafe-inline` cho script. `style-src` KHÔNG có `unsafe-inline`
 * cho thẻ `<style>`/`<link>`; thuộc tính `style=""` do React gán qua CSSOM nên không bị CSP chặn.
 */
export function buildContentSecurityPolicy(options: CspOptions): string {
  const directives: readonly (readonly [string, readonly string[]])[] = [
    ['default-src', ["'self'"]],
    ['script-src', ["'self'"]],
    ['style-src', ["'self'", ...options.inlineStyleHashes]],
    ['font-src', ["'self'", 'data:']],
    // `data:` + `blob:`: ảnh nhúng trong CSS/canvas (chứng nhận Green Quest xuất ảnh qua canvas).
    ['img-src', ["'self'", 'data:', 'blob:']],
    ['connect-src', ["'self'"]],
    ['media-src', ["'self'", 'blob:']],
    ['manifest-src', ["'self'"]],
    ['worker-src', ["'self'", 'blob:']],
    ['object-src', ["'none'"]],
    ['base-uri', ["'self'"]],
    ['form-action', ["'self'"]],
    ['frame-ancestors', ["'none'"]],
    ['upgrade-insecure-requests', []],
  ];
  return directives.map(([name, values]) => [name, ...values].join(' ')).join('; ');
}

/** 7 ngày, không `immutable`: URL phông cố định nên vẫn có thể thay bằng cách đổi tên tệp/đợi hết hạn. */
export const FONT_CACHE_CONTROL = 'public, max-age=604800';

/**
 * R2 (OQ-28a, PO đã duyệt): `immutable` CHỈ cho JS/CSS do Vite phát với băm nội dung trong tên tệp (`/assets/*.js|css`;
 * `public/` không chứa .js/.css nên mọi tệp khớp đều có băm — `check-p2-build` kiểm lại trên từng bản build).
 * KHÔNG áp cho HTML, `/assets/fonts/*` hay ảnh `public/` có URL cố định. Chưa kiểm cú pháp splat giữa đường dẫn trên Cloudflare
 * Preview: nếu Cloudflare không khớp thì chỉ mất lợi ích cache (mặc định vẫn là revalidate), không hỏng nội dung.
 */
export const HASHED_ASSET_CACHE_CONTROL = 'public, max-age=31536000, immutable';

export const PERMISSIONS_POLICY =
  'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()';

/** Nội dung `_headers` (cú pháp Cloudflare Pages). */
export function buildHeadersFile(options: CspOptions): string {
  const lines = [
    '# Sinh tự động bởi scripts/security-headers.ts (P-2 / BR-T050). Không sửa tay: sửa module rồi build lại.',
    '/*',
    `  Content-Security-Policy: ${buildContentSecurityPolicy(options)}`,
    '  X-Content-Type-Options: nosniff',
    '  Referrer-Policy: strict-origin-when-cross-origin',
    `  Permissions-Policy: ${PERMISSIONS_POLICY}`,
    '  X-Frame-Options: DENY',
    '  Cross-Origin-Opener-Policy: same-origin',
    '',
    '# P-3 (BR-T051): phông tự host có URL cố định (không băm) → cache 7 ngày, không đặt cờ bất biến; thay phông = đổi tên tệp.',
    '/assets/fonts/*',
    `  Cache-Control: ${FONT_CACHE_CONTROL}`,
    '',
    '# R2 (OQ-28a): JS/CSS có băm nội dung trong tên tệp → cache dài hạn bất biến.',
    '/assets/*.js',
    `  Cache-Control: ${HASHED_ASSET_CACHE_CONTROL}`,
    '/assets/*.css',
    `  Cache-Control: ${HASHED_ASSET_CACHE_CONTROL}`,
    '',
    '# Thư viện ảnh nội bộ: không lập chỉ mục (khớp robots.txt Disallow).',
    '/screenshots-16-9/*',
    '  X-Robots-Tag: noindex',
    '',
  ];
  return lines.join('\n');
}
