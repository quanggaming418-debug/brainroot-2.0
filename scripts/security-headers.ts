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
 * Nguồn ngoài DUY NHẤT được cho phép: Google Fonts (CSS ở fonts.googleapis.com, tệp phông ở fonts.gstatic.com).
 * Không `unsafe-eval`, không ký tự đại diện, không `unsafe-inline` cho script. `style-src` KHÔNG có `unsafe-inline`
 * cho thẻ `<style>`/`<link>`; thuộc tính `style=""` do React gán qua CSSOM nên không bị CSP chặn.
 */
export function buildContentSecurityPolicy(options: CspOptions): string {
  const directives: readonly (readonly [string, readonly string[]])[] = [
    ['default-src', ["'self'"]],
    ['script-src', ["'self'"]],
    ['style-src', ["'self'", 'https://fonts.googleapis.com', ...options.inlineStyleHashes]],
    ['font-src', ["'self'", 'https://fonts.gstatic.com', 'data:']],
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
    '# Thư viện ảnh nội bộ: không lập chỉ mục (khớp robots.txt Disallow).',
    '/screenshots-16-9/*',
    '  X-Robots-Tag: noindex',
    '',
  ];
  return lines.join('\n');
}
