// P-3 (BR-T051): chụp ảnh màn hình desktop (VI/EN) cho các route chính từ một bản build đang được phục vụ, và so sánh hai thư mục ảnh.
//   node scripts/capture-routes.mjs shoot --base http://127.0.0.1:4200 --out DIR [--v2-base http://127.0.0.1:4201]
//   node scripts/capture-routes.mjs diff --a DIRA --b DIRB      (so sánh pixel bằng canvas của trình duyệt; in % điểm ảnh khác)
// Chỉ ghi vào thư mục --out (đặt NGOÀI public/). Dùng để phát hiện hồi quy thị giác trước/sau tối ưu; không thay thế mắt người.
/* global document, window, Image */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const mode = process.argv[2];
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };

const ROUTES = [
  ['home', '/'], ['games', '/games'], ['tod', '/games/fact-act/play'], ['quest', '/quest'],
  ['learn', '/learn'], ['connect', '/connect'], ['about', '/about'], ['oq2', '/games/o-an-quan-xanh/play'],
];

async function shoot() {
  const base = arg('base', 'http://127.0.0.1:4200');
  const v2 = arg('v2-base', base);
  const out = arg('out', 'shots');
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  for (const locale of ['vi', 'en']) {
    for (const [width, height] of [[1440, 900]]) {
      const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
      await ctx.addInitScript((l) => { try { localStorage.setItem('brainroot.locale.v1', l); } catch { /* */ } }, locale);
      const page = await ctx.newPage();
      for (const [name, route] of ROUTES) {
        const root = name === 'oq2' ? v2 : base;
        await page.goto(root + route, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(1800);
        await page.screenshot({ path: join(out, `${name}-${locale}-${width}-fold.png`) });
        if (name !== 'oq2' && name !== 'tod') {
          // trang dài: cuộn từng đoạn để kích hoạt lazy/reveal rồi chụp toàn trang
          const h = await page.evaluate(() => document.documentElement.scrollHeight);
          for (let y = 0; y < h; y += 700) { await page.evaluate((yy) => window.scrollTo(0, yy), y); await page.waitForTimeout(120); }
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.waitForTimeout(400);
          await page.screenshot({ path: join(out, `${name}-${locale}-${width}-full.png`), fullPage: true });
        }
      }
      await ctx.close();
    }
  }
  await browser.close();
  console.error('shots written to', out);
}

async function diff() {
  const a = arg('a'); const b = arg('b');
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('about:blank');
  const names = readdirSync(a).filter((f) => f.endsWith('.png') && readdirSync(b).includes(f));
  const rows = [];
  for (const f of names) {
    const da = 'data:image/png;base64,' + readFileSync(join(a, f)).toString('base64');
    const db = 'data:image/png;base64,' + readFileSync(join(b, f)).toString('base64');
    const r = await page.evaluate(async ([x, y]) => {
      const load = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
      const [ia, ib] = await Promise.all([load(x), load(y)]);
      if (ia.width !== ib.width || ia.height !== ib.height) return { size: `${ia.width}x${ia.height} vs ${ib.width}x${ib.height}` };
      const cv = (i) => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
      const A = cv(ia); const B = cv(ib); let diff = 0; let sum = 0; let max = 0;
      for (let p = 0; p < A.length; p += 4) { const d = Math.abs(A[p] - B[p]) + Math.abs(A[p + 1] - B[p + 1]) + Math.abs(A[p + 2] - B[p + 2]); if (d > 24) diff++; sum += d; if (d > max) max = d; }
      return { px: A.length / 4, differing: diff, pct: (diff / (A.length / 4)) * 100, meanAbs: sum / (A.length / 4) / 3, max };
    }, [da, db]);
    rows.push({ file: f, ...r });
  }
  await browser.close();
  console.log(JSON.stringify(rows, null, 1));
  writeFileSync(arg('json', join(b, 'diff.json')), JSON.stringify(rows, null, 1));
}

if (mode === 'shoot') await shoot(); else if (mode === 'diff') await diff(); else console.error('mode: shoot | diff');
