// P-2 (BR-T050): máy chủ tĩnh CỤC BỘ mô phỏng Cloudflare Pages để kiểm thử `_headers` + SPA fallback.
// KHÔNG phải kiểm chứng trên hosting thật. Dùng: node scripts/serve-dist-headers.mjs <dist-dir> [port]
// Mô phỏng: áp quy tắc `_headers` (tiền tố, `*` ở cuối); URL không có tệp → trả index.html với HTTP 200
// (đúng hành vi SPA fallback của Cloudflare khi không có 404.html); đường dẫn có đuôi tệp mà thiếu → 404.
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';

const root = resolve(process.argv[2] ?? 'dist');
const port = Number(process.argv[3] ?? 4173);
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
const matches = (pattern, path) => (pattern.endsWith('*') ? path.startsWith(pattern.slice(0, -1)) : path === pattern);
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
  res.writeHead(status, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', ...headers });
  res.end(readFileSync(file));
}).listen(port, '127.0.0.1', () => console.log(`serving ${root} on http://127.0.0.1:${port} (${rules.length} header rule block(s))`));
