// P-2 (BR-T050): kiểm kê và quét nội dung một thư mục build (dist) — theo TÊN, ĐỊNH DẠNG (magic bytes) và NỘI DUNG.
// Chỉ ĐỌC; không sửa/xóa gì. Dùng: node scripts/audit-dist-contents.mjs <dist-dir> [--json]
// Hạn chế đã biết: không đối chiếu được nội dung 43 thẻ Truth or Dare không công khai (văn bản gốc không có trong repo);
// chỉ chặn được theo tên/định dạng tệp nguồn và theo bộ thẻ Ô ăn quan nội bộ nếu internal-data/ có mặt.
import { existsSync, readdirSync, readFileSync, statSync, openSync, readSync, closeSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';

const dir = resolve(process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'dist');
const asJson = process.argv.includes('--json');
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(dir);
const rel = (f) => relative(dir, f).replace(/\\/g, '/');

const byExt = {};
let bytes = 0;
for (const f of files) { const e = extname(f).toLowerCase() || '(none)'; const s = statSync(f).size; bytes += s; (byExt[e] ??= { count: 0, bytes: 0 }); byExt[e].count++; byExt[e].bytes += s; }

const findings = [];
const add = (severity, rule, file, detail = '') => findings.push({ severity, rule, file, detail });

// 1) Tên / đuôi tệp không được có trong bản công khai.
const BAD_EXT = new Set(['.pdf', '.zip', '.rar', '.7z', '.map', '.psd', '.ai', '.fig', '.sketch', '.docx', '.doc', '.pptx', '.xlsx', '.csv', '.env', '.bak', '.log', '.tmp', '.sqlite', '.db', '.pem', '.key', '.md']);
const BAD_NAME = /(internal|asset-manifest|secret|credential|\.env|cards\.internal|DesignKit|PolishKit|evidence|backup|dist-full|brainroot-assets|\.git|node_modules|thumbs\.db|\.ds_store)/i;
for (const f of files) {
  if (BAD_EXT.has(extname(f).toLowerCase())) add('FAIL', 'bad-extension', rel(f));
  if (BAD_NAME.test(rel(f))) add('FAIL', 'bad-name', rel(f));
}

// 2) Magic bytes: PDF / ZIP-OOXML / PSD / SQLite lẫn trong tệp có đuôi khác.
const MAGIC = [['%PDF', 'pdf'], ['PK\u0003\u0004', 'zip/ooxml'], ['8BPS', 'psd'], ['SQLite format', 'sqlite'], ['-----BEGIN', 'pem']];
for (const f of files) {
  const fd = openSync(f, 'r'); const buf = Buffer.alloc(16); const n = readSync(fd, buf, 0, 16, 0); closeSync(fd);
  const head = buf.subarray(0, n).toString('latin1');
  for (const [sig, kind] of MAGIC) if (head.startsWith(sig)) add('FAIL', `magic-${kind}`, rel(f));
}

// 3) Quét nội dung tệp văn bản.
const TEXT = /\.(js|mjs|css|html|json|svg|txt|xml|webmanifest)$/i;
const textFiles = files.filter((f) => TEXT.test(f));
const RULES = [
  ['FAIL', 'source-map-reference', /sourceMappingURL=/],
  ['FAIL', 'local-path', /[A-Za-z]:\\\\?Users\\\\?|OneDrive|\/Users\/[A-Za-z0-9_.-]+\//],
  ['FAIL', 'internal-reference', /internal-data|cards\.internal|DesignKit|PolishKit|evidence-baseline|brainroot-assets|dist-full|OQV2_PUBLICATION_APPROVAL|OQV2_DECK_FILE/],
  ['FAIL', 'pdf-reference', /\.pdf\b/i],
  ['FAIL', 'secret-aws', /AKIA[0-9A-Z]{16}/],
  ['FAIL', 'secret-google-api-key', /AIza[0-9A-Za-z_-]{35}/],
  ['FAIL', 'secret-github-token', /gh[pousr]_[A-Za-z0-9]{30,}/],
  ['FAIL', 'secret-openai-style', /sk-[A-Za-z0-9]{32,}/],
  ['FAIL', 'secret-jwt', /eyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\./],
  ['FAIL', 'secret-private-key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['FAIL', 'service-role', /service_role|SUPABASE_|FIREBASE_|CLOUDFLARE_API/i],
  ['WARN', 'secret-like-assignment', /(api[_-]?key|secret|passw(or)?d|access[_-]?token)\s*["']?\s*[:=]\s*["'][^"']{8,}["']/i],
];
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const emails = new Map();
const texts = new Map();
for (const f of textFiles) {
  const t = readFileSync(f, 'utf8'); texts.set(f, t);
  for (const [sev, rule, re] of RULES) { const m = re.exec(t); if (m) add(sev, rule, rel(f), t.slice(Math.max(0, m.index - 20), m.index + 60).replace(/\s+/g, ' ')); }
  for (const e of t.match(EMAIL) ?? []) { if (/\.(png|webp|svg|jpg|js|css)$/i.test(e)) continue; (emails.get(e) ?? emails.set(e, new Set()).get(e)).add(rel(f)); }
}

// 4) Bộ thẻ Ô ăn quan nội bộ (nếu có trên máy): không được xuất hiện trong bản OFF/DEMO.
const cardsFile = process.env.OQV2_DECK_FILE ?? 'internal-data/cards.internal.json';
let deckChecked = 'NOT RUN (không có internal-data/ trên máy này)';
if (existsSync(cardsFile)) {
  const deck = JSON.parse(readFileSync(cardsFile, 'utf8')).cards;
  const all = [...texts.values()].join('\n');
  const hits = deck.filter((c) => all.includes(c.title.slice(0, 28)) || all.includes(c.sampleAnswer.slice(0, 28))).length;
  deckChecked = `${deck.length} thẻ nội bộ đối chiếu, ${hits} thẻ xuất hiện`;
  if (hits) add('FAIL', 'internal-deck-leak', '(bundle)', `${hits} thẻ`);
}

// 5) Tệp công khai không được tham chiếu tĩnh bởi bundle (chỉ KIỂM KÊ cho P-4; KHÔNG xóa).
const allText = [...texts.values()].join('\n');
const publicish = files.filter((f) => !/\/assets\/[^/]+-[A-Za-z0-9_-]{8}\.(js|css)$/.test(rel(f)) && !/\.(js|css|html|txt|xml)$/.test(f) && !rel(f).startsWith('_'));
const unreferenced = publicish.filter((f) => !allText.includes(rel(f)) && !allText.includes(rel(f).split('/').pop())).map(rel);

const fails = findings.filter((x) => x.severity === 'FAIL');
const out = {
  dir: dir.replace(/\\/g, '/'), files: files.length, bytes, byExt, deckChecked,
  topLevel: Object.fromEntries(readdirSync(dir).map((n) => [n, statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)).length : 1])),
  emails: [...emails].map(([e, fs]) => ({ email: e, files: [...fs] })),
  findings, unreferencedCount: unreferenced.length, unreferenced: unreferenced.slice(0, 80),
  result: fails.length ? 'FAIL' : 'PASS',
};
if (asJson) console.log(JSON.stringify(out, null, 1));
else {
  console.log(`${out.result}: ${files.length} tệp, ${(bytes / 1048576).toFixed(2)} MB trong ${out.dir}`);
  console.log('Theo đuôi:', Object.entries(byExt).map(([e, v]) => `${e}×${v.count}`).join(' '));
  console.log('Bộ thẻ nội bộ:', deckChecked);
  for (const x of findings) console.log(`  ${x.severity} ${x.rule}: ${x.file} ${x.detail}`);
  console.log(`Email trong bundle: ${out.emails.length ? out.emails.map((e) => e.email).join(', ') : 'không'}`);
  console.log(`Tệp không được tham chiếu tĩnh (kiểm kê cho P-4, không xóa): ${unreferenced.length}`);
}
process.exit(fails.length ? 1 : 0);
