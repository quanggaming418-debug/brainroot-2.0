// P-2 (BR-T050): kiểm tra tĩnh một thư mục build về header/CSP, SEO và tài nguyên công khai.
// Dùng: node scripts/check-p2-build.mjs <dist-dir> --mode off|demo|full [--expect-origin https://host]
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const dir = resolve(args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--mode' && args[args.indexOf(a) - 1] !== '--expect-origin') ?? 'dist');
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const mode = opt('--mode') ?? 'off';
const origin = opt('--expect-origin') ?? '';
const failures = [];
const check = (ok, message) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${message}`); if (!ok) failures.push(message); };
const read = (name) => (existsSync(join(dir, name)) ? readFileSync(join(dir, name), 'utf8') : null);

const html = read('index.html') ?? '';
const headers = read('_headers');
check(headers !== null, '_headers có trong build');
const csp = /Content-Security-Policy:\s*(.+)/.exec(headers ?? '')?.[1] ?? '';
check(csp.length > 0, 'CSP có trong _headers');
check(!/\*/.test(csp) && !/unsafe-eval/.test(csp) && !/unsafe-inline/.test(csp), 'CSP không có ký tự đại diện / unsafe-eval / unsafe-inline');

// Mọi <style> nội tuyến phải có băm trong style-src; không có <script> nội tuyến; không có thuộc tính on*=.
const styleBlocks = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
for (const block of styleBlocks) {
  const hash = `'sha256-${createHash('sha256').update(block, 'utf8').digest('base64')}'`;
  check(csp.includes(hash), `băm <style> nội tuyến ${hash} có trong CSP`);
}
check(![...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>/g)].length, 'index.html không có <script> nội tuyến');
check(!/\son[a-z]+\s*=/.test(html), 'index.html không có thuộc tính sự kiện nội tuyến');
check(!/style="/.test(html), 'index.html không có thuộc tính style nội tuyến');

const robots = read('robots.txt');
check(robots !== null && /Disallow: .*\/screenshots/.test(robots), 'robots.txt có và chặn /screenshots');
const sitemap = read('sitemap.xml');
if (origin) {
  check(sitemap !== null, 'sitemap.xml có (đã biết origin)');
  const locs = [...(sitemap ?? '').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const expected = ['/', '/games', '/games/fact-act/play', '/quest', '/learn', '/connect', '/about'];
  if (mode !== 'off') expected.push('/games/o-an-quan-xanh/play');
  const want = expected.map((p) => (p === '/' ? `${origin}/` : `${origin}${p}`));
  check(JSON.stringify(locs) === JSON.stringify(want), `sitemap khớp chế độ ${mode}: ${locs.length} URL`);
  check(!locs.some((u) => /screenshots/.test(u)), 'sitemap không có /screenshots');
  const ogImage = /property="og:image" content="([^"]+)"/.exec(html)?.[1];
  check(Boolean(ogImage) && ogImage.startsWith(origin), 'og:image là URL tuyệt đối trên origin');
  if (ogImage) check(existsSync(join(dir, ogImage.slice(origin.length))), 'tệp og:image tồn tại trong build');
  check(/name="twitter:card" content="summary_large_image"/.test(html), 'twitter:card có');
  check(/Sitemap: /.test(robots ?? ''), 'robots.txt trỏ tới sitemap');
} else {
  check(sitemap === null, 'không có sitemap.xml khi không biết origin');
  check(!/og:image"/.test(html), 'không phát og:image tuyệt đối khi không biết origin');
}
check(!/rel="canonical"/.test(html), 'canonical KHÔNG tĩnh trong index.html (đặt theo route lúc chạy)');
check(!/<title>[^<]*<\/title>[\s\S]*<title>/.test(html), 'một thẻ <title>');

console.log(failures.length ? `\nFAIL: ${failures.length} kiểm tra không đạt` : '\nPASS: tất cả kiểm tra đạt');
process.exit(failures.length ? 1 : 0);
