import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { buildHeadersFile, FONT_CACHE_CONTROL } from '../scripts/security-headers';

// P-3 (BR-T051) — phông tự host, không còn nguồn ngoài, không preload thừa, chính sách cache phông thận trọng.

const FONT_DIR = 'public/assets/fonts/be-vietnam-pro';
const read = (file: string): string => readFileSync(file, 'utf8');

test('P-3: fonts.css khai báo đủ 6 độ đậm × 3 tập con và mọi tệp WOFF2 đều tồn tại', () => {
  const css = read('src/styles/fonts.css');
  const faces = css.match(/@font-face\s*{[^}]*}/g) ?? [];
  assert.equal(faces.length, 18);
  const weights = new Set<string>();
  const subsets = new Set<string>();
  for (const face of faces) {
    assert.match(face, /font-family:\s*'Be Vietnam Pro'/);
    assert.match(face, /font-display:\s*swap/);
    assert.match(face, /unicode-range:\s*U\+/);
    const url = /url\('([^']+)'\)\s*format\('woff2'\)/.exec(face)?.[1];
    assert.ok(url, 'mỗi @font-face có url woff2');
    assert.ok(url.startsWith('/assets/fonts/be-vietnam-pro/'), `${url} phải là tệp cùng origin`);
    assert.ok(existsSync(join('public', url)), `${url} tồn tại trong public/`);
    weights.add(/font-weight:\s*(\d+)/.exec(face)?.[1] ?? '');
    subsets.add(/BeVietnamPro-\d+-([a-z-]+)\.woff2/.exec(url)?.[1] ?? '');
  }
  assert.deepEqual([...weights].sort(), ['400', '500', '600', '700', '800', '900']);
  assert.deepEqual([...subsets].sort(), ['latin', 'latin-ext', 'vietnamese']);
  const woff2 = readdirSync(FONT_DIR).filter((name) => name.endsWith('.woff2'));
  assert.equal(woff2.length, 18, 'không có tệp phông thừa/thiếu');
});

test('P-3: giấy phép OFL đi kèm phông và provenance nằm ngoài public/', () => {
  assert.ok(existsSync(join(FONT_DIR, 'OFL.txt')));
  assert.match(read(join(FONT_DIR, 'OFL.txt')), /SIL OPEN FONT LICENSE Version 1\.1/i);
  assert.ok(existsSync('reference/fonts/be-vietnam-pro/README.md'));
  assert.ok(!existsSync(join(FONT_DIR, 'README.md')), 'README provenance không được phát hành trong public/');
});

test('P-3: index.html không gọi Google Fonts và không preload hero cho mọi route', () => {
  const html = read('index.html');
  assert.ok(!/fonts\.(googleapis|gstatic)\.com/.test(html));
  assert.ok(!/rel="stylesheet"/.test(html), 'không có stylesheet ngoài chặn render');
  assert.ok(!/hero-garden-v4/.test(html), 'preload tĩnh của hero chỉ có ích ở Home, lãng phí ~285 KB ở các route khác');
});

test('P-3: không còn tham chiếu Google Fonts trong mã nguồn CSS/TS của site', () => {
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
  const offenders = walk('src').filter((file) => /\.(css|ts|tsx)$/.test(file) && /fonts\.(googleapis|gstatic)\.com/.test(read(file)));
  assert.deepEqual(offenders, []);
});

test('P-3: _headers cache phông 7 ngày, không immutable (URL phông cố định); R2: immutable chỉ cho JS/CSS băm', () => {
  assert.equal(FONT_CACHE_CONTROL, 'public, max-age=604800');
  const file = buildHeadersFile({ inlineStyleHashes: [] });
  assert.match(file, /\/assets\/fonts\/\*\n {2}Cache-Control: public, max-age=604800\n/);
  const blocks = file.split(/\n(?=\/)/);
  const immutableBlocks = blocks.filter((block) => /immutable/.test(block)).map((block) => block.split('\n')[0]);
  assert.deepEqual(immutableBlocks, ['/assets/*.js', '/assets/*.css'], 'immutable chỉ cho JS/CSS, không cho HTML/phông/ảnh');
  assert.ok(!blocks.some((block) => block.startsWith('/*\n') && /immutable/.test(block)), 'khối /* (HTML) không được immutable');
  assert.ok(!/fonts\.(googleapis|gstatic)\.com/.test(file), 'CSP không còn nguồn ngoài');
});

test('P-3: khung tải của Truth or Dare cao bằng bàn chơi để footer không dịch (CLS)', () => {
  const v1 = read('src/styles/truth-or-dare-v1.css');
  const final = read('src/styles/truth-or-dare-final.css');
  const shell = /\.tod-loading-shell\s*{[^}]*min-height:\s*([^;]+);/.exec(v1)?.[1]?.trim();
  const tabletop = /\.tod-tabletop\s*{\s*\/\* The table now runs full-bleed[^*]*\*\/\s*min-height:\s*([^;]+);/.exec(final)?.[1]?.trim();
  assert.ok(shell && tabletop, 'tìm thấy min-height của cả hai');
  assert.equal(shell, tabletop);
});
