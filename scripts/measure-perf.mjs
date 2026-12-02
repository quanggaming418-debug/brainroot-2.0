// P-3 (BR-T051): đo hiệu năng LAB của một bản build đang được phục vụ (xem scripts/serve-dist-headers.mjs).
// Chỉ ĐỌC, không sửa gì. Không phải RUM/Lighthouse; không đo INP thật (xem "interactions" bên dưới).
//
//   node scripts/measure-perf.mjs --base http://127.0.0.1:4200 --out evidence.json [--runs 5]
//        [--profile desktop|throttled] [--routes /,/games,…] [--block-fonts] [--label before]
//
// Mỗi lần chạy: ngữ cảnh trình duyệt MỚI (cache lạnh) → điều hướng "cold" → điều hướng lại cùng ngữ cảnh ("warm", cache HTTP
// còn, máy chủ trả 304 do max-age=0). Số liệu: FCP, LCP (+phần tử), CLS (cửa sổ phiên), TBT-lab (Σ(long task−50ms) sau FCP trong
// cửa sổ quan sát), byte/yêu cầu theo CDP (encodedDataLength), JS ban đầu (trước sự kiện load), phông, long task.
// Profile "throttled": CPU 4× + mạng 8 Mbps xuống / 4 Mbps lên / 100 ms RTT (áp dụng cả cho localhost và Google Fonts).
/* global window, document */
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const flag = (n) => process.argv.includes(`--${n}`);
const base = arg('base', 'http://127.0.0.1:4200');
const out = arg('out', 'perf.json');
const runs = Number(arg('runs', '5'));
const profile = arg('profile', 'desktop');
const label = arg('label', 'run');
const SETTLE_MS = Number(arg('settle', '2500'));
const routes = (arg('routes', '/,/games,/games/fact-act/play,/games/o-an-quan-xanh/play,/quest,/learn,/connect,/about')).split(',');
const blockFonts = flag('block-fonts');

const initScript = () => {
  const m = (window.__m = { fcp: null, lcp: [], shifts: [], long: [], events: [] });
  const obs = (type, cb, extra = {}) => { try { new PerformanceObserver((l) => l.getEntries().forEach(cb)).observe({ type, buffered: true, ...extra }); } catch { /* không hỗ trợ */ } };
  obs('paint', (e) => { if (e.name === 'first-contentful-paint') m.fcp = e.startTime; });
  obs('largest-contentful-paint', (e) => m.lcp.push({ t: e.startTime, size: e.size, url: e.url, tag: e.element ? e.element.tagName : null, cls: e.element ? String(e.element.className).slice(0, 60) : null }));
  obs('layout-shift', (e) => { if (!e.hadRecentInput) m.shifts.push({ t: e.startTime, v: e.value, src: (e.sources ?? []).slice(0, 2).map((s) => (s.node ? s.node.nodeName + '.' + String(s.node.className).slice(0, 40) : '?')) }); });
  obs('longtask', (e) => m.long.push({ t: e.startTime, d: e.duration }));
  obs('event', (e) => m.events.push({ n: e.name, t: e.startTime, d: e.duration, p: e.processingEnd - e.processingStart, x: e.interactionId || 0 }), { durationThreshold: 16 });
};

function cls(shifts) { // cửa sổ phiên: khoảng cách < 1 s, tối đa 5 s; lấy cửa sổ lớn nhất
  let best = 0, cur = 0, start = 0, last = 0;
  for (const s of shifts) {
    if (cur && (s.t - last > 1000 || s.t - start > 5000)) { best = Math.max(best, cur); cur = 0; }
    if (!cur) start = s.t;
    cur += s.v; last = s.t;
  }
  return Math.max(best, cur);
}
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };

async function measureNav(page, url, net) {
  net.length = 0;
  const t0 = Date.now();
  await page.goto(url, { waitUntil: 'load' });
  const loadAt = await page.evaluate(() => performance.timing.loadEventEnd - performance.timing.navigationStart || performance.now());
  await page.waitForTimeout(SETTLE_MS);
  const m = await page.evaluate(() => ({
    ...window.__m,
    nav: (() => { const n = performance.getEntriesByType('navigation')[0]; return n ? { dcl: n.domContentLoadedEventEnd, load: n.loadEventEnd, ttfb: n.responseStart } : null; })(),
    fonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.weight}`),
    imgs: [...document.images].map((i) => ({ w: i.naturalWidth, h: i.naturalHeight, cw: i.clientWidth, ch: i.clientHeight, lazy: i.loading, hasDim: i.hasAttribute('width') && i.hasAttribute('height') })),
  }));
  const lcp = m.lcp.length ? m.lcp[m.lcp.length - 1] : null;
  const fcp = m.fcp;
  const tbt = m.long.filter((l) => fcp !== null && l.t >= fcp).reduce((s, l) => s + Math.max(0, l.d - 50), 0);
  const kind = (r) => r.type;
  const sum = (f) => net.filter(f).reduce((s, r) => s + r.bytes, 0);
  const preLoad = (r) => r.start < (m.nav?.load ?? Infinity);
  const origin = new URL(base).origin;
  return {
    fcp, lcp: lcp?.t ?? null, lcpEl: lcp ? `${lcp.tag}${lcp.cls ? '.' + lcp.cls : ''} ${lcp.url ? lcp.url.split('/').slice(-2).join('/') : ''}`.trim() : null,
    cls: cls(m.shifts), shifts: m.shifts.length, tbt, longTasks: m.long.length, longMax: m.long.reduce((x, l) => Math.max(x, l.d), 0),
    ttfb: m.nav?.ttfb ?? null, dcl: m.nav?.dcl ?? null, load: m.nav?.load ?? null,
    requests: net.length, bytes: sum(() => true), firstPartyBytes: sum((r) => r.url.startsWith(origin)), thirdPartyBytes: sum((r) => !r.url.startsWith(origin)),
    thirdPartyRequests: net.filter((r) => !r.url.startsWith(origin)).length,
    jsInitialBytes: sum((r) => kind(r) === 'Script' && preLoad(r)), jsTotalBytes: sum((r) => kind(r) === 'Script'),
    jsInitialFiles: net.filter((r) => kind(r) === 'Script' && preLoad(r)).length,
    cssBytes: sum((r) => kind(r) === 'Stylesheet'), imageBytes: sum((r) => kind(r) === 'Image'), imageCount: net.filter((r) => kind(r) === 'Image').length,
    fontBytes: sum((r) => kind(r) === 'Font'), fontRequests: net.filter((r) => kind(r) === 'Font').length, fontsLoaded: m.fonts,
    imgNoDims: m.imgs.filter((i) => !i.hasDim).length, imgTotal: m.imgs.length,
    lcpAtMs: lcp?.t ?? null, biggestImages: [...net].filter((r) => kind(r) === 'Image').sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((r) => `${r.url.split('/').slice(-1)[0]}:${r.bytes}`),
    wall: Date.now() - t0, loadAt,
  };
}

const browser = await chromium.launch();
const results = [];
// khởi động nóng trình duyệt + máy chủ (không tính)
{ const c = await browser.newContext(); const p = await c.newPage(); await p.goto(base + '/', { waitUntil: 'load' }).catch(() => {}); await c.close(); }
for (const route of routes) {
  const cold = [], warm = [];
  for (let i = 0; i < runs; i++) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.addInitScript(initScript);
    if (blockFonts) await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    const net = []; const pending = new Map();
    const st = { t0: null };
    cdp.on('Network.requestWillBeSent', (e) => {
      const ts = e.timestamp * 1000;
      if (st.t0 === null) st.t0 = ts;
      pending.set(e.requestId, { url: e.request.url, start: ts - st.t0, type: e.type });
    });
    cdp.on('Network.responseReceived', (e) => { const p = pending.get(e.requestId); if (p) { p.type = e.type; p.status = e.response.status; p.fromCache = e.response.fromDiskCache || e.response.fromPrefetchCache; } });
    cdp.on('Network.loadingFinished', (e) => { const p = pending.get(e.requestId); if (p) { net.push({ ...p, bytes: e.encodedDataLength }); } });
    if (profile === 'throttled') {
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 100, downloadThroughput: (8 * 1024 * 1024) / 8, uploadThroughput: (4 * 1024 * 1024) / 8 });
    }
    // mốc thời gian yêu cầu tính từ yêu cầu đầu tiên của mỗi lần điều hướng
    const nav = async () => { st.t0 = null; return measureNav(page, base + route, net); };
    cold.push(await nav());
    warm.push(await nav());
    await ctx.close();
  }
  results.push({ route, cold, warm });
  console.error(`[${label}/${profile}] ${route}: cold LCP med ${median(cold.map((r) => r.lcp))?.toFixed(0)} ms, warm ${median(warm.map((r) => r.lcp))?.toFixed(0)} ms`);
}
await browser.close();
writeFileSync(out, JSON.stringify({ label, profile, base, runs, blockFonts, settleMs: SETTLE_MS, at: new Date().toISOString(), results }, null, 1));
console.error('written', out);
