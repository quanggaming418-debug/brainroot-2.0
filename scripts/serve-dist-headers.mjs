// P-2 (BR-T050): máy chủ tĩnh CỤC BỘ mô phỏng Cloudflare Pages để kiểm thử `_headers` + SPA fallback.
// KHÔNG phải kiểm chứng trên hosting thật. Dùng: node scripts/serve-dist-headers.mjs <dist-dir> [port]
// P-3: thêm gzip (mặc định; `--no-compress` để tắt), ETag/304 và `Cache-Control: public, max-age=0, must-revalidate` giống phản hồi
// Cloudflare Pages quan sát được (Cloudflare thật dùng Brotli/gzip) để đo hiệu năng nhất quán. KHÔNG phải hosting thật.
// Mô phỏng: áp quy tắc `_headers` (tiền tố, `*` ở cuối); URL không có tệp → trả index.html với HTTP 200
// (đúng hành vi SPA fallback của Cloudflare khi không có 404.html); đường dẫn có đuôi tệp mà thiếu → 404.
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { gzipSync } from 'node:zlib';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';

const root = resolve(process.argv[2] ?? 'dist');
const port = Number(process.argv.slice(3).find((a) => /^\d+$/.test(a)) ?? 4173);
const compress = !process.argv.includes('--no-compress');
const COMPRESSIBLE = /^(text\/|application\/(json|xml|javascript)|image\/svg)/;
const cache = new Map();
function load(file) {
  const key = file;
  if (!cache.has(key)) {
    const raw = readFileSync(file);
    cache.set(key, { raw, gz: null, etag: `"${createHash('sha1').update(raw).digest('hex').slice(0, 20)}"` });
  }
  return cache.get(key);
}
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
};

function parseHeaders(text) {
  const rules = [];
  let current = null;
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    if (!/^\s/.test(raw)) { current = { pattern: raw.trim(), headers: [] }; rules.push(current); continue; }
    const i = raw.indexOf(':');
    if (current && i > 0) current.headers.push([raw.slice(0, i).trim(), raw.slice(i + 1).trim()]);
  }
  return rules;
}
// `*` khớp mọi chuỗi (kể cả ở giữa đường dẫn, ví dụ `/assets/*.js`); không có `*` → so khớp chính xác.
const escapeRe = (text) => text.replace(/[.+?^${}()|[\]\\]/g, (c) => `\\${c}`);
const matches = (pattern, path) => (pattern.includes('*') ? new RegExp(`^${pattern.split('*').map(escapeRe).join('.*')}$`).test(path) : path === pattern);
const rules = existsSync(join(root, '_headers')) ? parseHeaders(readFileSync(join(root, '_headers'), 'utf8')) : [];

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  let path = decodeURIComponent(url.pathname);
  const target = normalize(join(root, path));
  let file = target.startsWith(root + sep) || target === root ? target : null;
  let status = 200;
  if (file && existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file || !existsSync(file)) {
    if (extname(path)) { status = 404; file = null; } else file = join(root, 'index.html');
  }
  const headers = {};
  for (const rule of rules) if (matches(rule.pattern, path)) for (const [k, v] of rule.headers) headers[k] = v;
  if (!file) { res.writeHead(404, { 'Content-Type': 'text/plain', ...headers }); res.end('Not found'); return; }
  const type = TYPES[extname(file)] ?? 'application/octet-stream';
  const entry = load(file);
  const out = { 'Content-Type': type, ETag: entry.etag, 'Cache-Control': 'public, max-age=0, must-revalidate', ...headers };
  if (status === 200 && req.headers['if-none-match'] === entry.etag) { res.writeHead(304, out); res.end(); return; }
  let body = entry.raw;
  const acceptsGzip = String(req.headers['accept-encoding'] ?? '').includes('gzip');
  if (compress && acceptsGzip && COMPRESSIBLE.test(type)) {
    if (!entry.gz) entry.gz = gzipSync(entry.raw, { level: 6 });
    body = entry.gz;
    out['Content-Encoding'] = 'gzip';
    out.Vary = 'Accept-Encoding';
  }
  res.writeHead(status, { ...out, 'Content-Length': body.length });
  res.end(body);
}).listen(port, '127.0.0.1', () => console.log(`serving ${root} on http://127.0.0.1:${port} (${rules.length} header rule block(s))`));
