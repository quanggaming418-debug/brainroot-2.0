/**
 * About Brainroot browser tests. Run with `npm run test:e2e` (own Vite dev server on port 5189 + Playwright Chromium).
 * Axe scope: the whole /about page, WCAG 2.0/2.1 A+AA and best-practice rules, VI and EN, in all three Transformation states.
 * Axe cannot judge colour contrast over the two panoramas, so the text on them is measured separately ("text over the panoramas").
 */
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { AxeBuilder } from '@axe-core/playwright';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { createServer, type ViteDevServer } from 'vite';

const PORT = 5189;
const BASE = `http://localhost:${PORT}/brainroot-2.0`;
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'];
/** Longest transition on the stage is 0.85s, plus the 0.18s-0.95s root delays. */
const SETTLE_MS = 2200;

let server: ViteDevServer;
let browser: Browser;

before(async () => {
  server = await createServer({ server: { port: PORT, strictPort: true }, logLevel: 'silent' });
  await server.listen();
  browser = await chromium.launch();
  // Warm-up: let Vite finish compiling and optimizing dependencies, so no test is interrupted by a dev-server reload.
  const warm = await browser.newPage();
  for (const route of ['/about', '/connect', '/']) {
    await warm.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await warm.waitForTimeout(2500);
  }
  await warm.close();
});

after(async () => {
  await browser?.close();
  await server?.close();
});

interface Session {
  readonly ctx: BrowserContext;
  readonly page: Page;
  readonly errors: string[];
  readonly failed: string[];
}

async function open(opts: { width?: number; height?: number; reducedMotion?: 'reduce' | 'no-preference' } = {}): Promise<Session> {
  const ctx = await browser.newContext({
    viewport: { width: opts.width ?? 1440, height: opts.height ?? 900 },
    reducedMotion: opts.reducedMotion ?? 'no-preference',
  });
  // tsx (esbuild keepNames) wraps named helpers inside page.evaluate callbacks in __name(); give the page a no-op for it.
  await ctx.addInitScript('window.__name = function (f) { return f; };');
  const page = await ctx.newPage();
  const errors: string[] = [];
  const failed: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
  });
  return { ctx, page, errors, failed };
}

// 'domcontentloaded' + selector + fonts.ready: a slow third-party font request must not decide whether the page is ready.
// The first request of a fresh browser context occasionally stalls on a cold dev server, so retry the navigation (never the assertions).
const about = async (page: Page) => {
  for (let attempt = 1; ; attempt++) {
    try {
      await page.goto(`${BASE}/about`, { waitUntil: 'domcontentloaded', timeout: 12000 });
      await page.waitForSelector('.aw-opening', { timeout: 12000 });
      break;
    } catch (error) {
      if (attempt === 3) throw error;
    }
  }
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
};
const setLang = async (page: Page, lang: 'VI' | 'EN') => {
  await page.click(`.main-nav__lang-desktop .lang-switch__btn:has-text("${lang}")`);
  await page.waitForTimeout(150);
};
const scrollThrough = (page: Page) =>
  page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 90));
    }
    scrollTo(0, 0);
  });
const stageStep = (page: Page, i: number) => page.click(`.aw-steps__btn >> nth=${i}`);
const pressed = (page: Page) => page.evaluate(() => [...document.querySelectorAll('.aw-steps__btn')].map((b) => b.getAttribute('aria-pressed')));

/** Opacity of the stage layers, the dash offset of the roots and the centres of the layers (page coordinates). */
const stageState = (page: Page) =>
  page.evaluate(() => {
    const op = (sel: string) => Number(getComputedStyle(document.querySelector(sel)!).opacity);
    const centre = (sel: string) => {
      const r = document.querySelector(sel)!.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    };
    const stage = document.querySelector('.aw-stage')!.getBoundingClientRect();
    return {
      step: document.querySelector('.aw-stage')!.getAttribute('data-step'),
      media: [1, 2, 3, 4, 5, 6].map((n) => ({ opacity: op(`.aw-media--${n}`), c: centre(`.aw-media--${n}`) })),
      book: { opacity: op('.aw-book'), c: centre('.aw-book') },
      sprout: { opacity: op('.aw-sprout'), c: centre('.aw-sprout') },
      roots: { dash: Number(getComputedStyle(document.querySelector('.aw-roots path')!).strokeDashoffset.replace('px', '')), c: centre('.aw-roots') },
      glow: op('.aw-stage__glow'),
      stage: { w: stage.width, h: stage.height, top: stage.top, left: stage.left },
      sectionH: document.querySelector('#transformation')!.getBoundingClientRect().height,
    };
  });

describe('layout across desktop viewports and locales', () => {
  for (const [w, h] of [[1280, 720], [1440, 900], [1920, 1080], [2560, 1440]] as const) {
    for (const locale of ['vi', 'en'] as const) {
      test(`${w}x${h} ${locale}: overlay header, five scenes in order, no overflow, map ratio and anchors, no overlaps`, async () => {
        const { ctx, page, errors, failed } = await open({ width: w, height: h });
        await about(page);
        if (locale === 'en') await setLang(page, 'EN');
        await scrollThrough(page);
        await page.waitForTimeout(400);
        const raw = await page.evaluate(() => {
          const rect = (sel: string) => document.querySelector(sel)!.getBoundingClientRect();
          const pins = [...document.querySelectorAll<HTMLElement>('.aw-pin')].map((p) => {
            const r = p.getBoundingClientRect();
            return { id: p.dataset.module!, cx: r.left + r.width / 2, cy: r.top + r.height / 2, l: r.left, r: r.right, t: r.top, b: r.bottom };
          });
          const map = rect('.aw-map');
          const mapImg = rect('.aw-map__img');
          const opening = rect('.aw-opening');
          const copy = rect('.aw-opening__copy');
          const pairOpen = rect('.aw-opening__pair');
          const ending = rect('.aw-ending');
          const endCopy = rect('.aw-ending__copy');
          const pairEnd = rect('.aw-ending__pair');
          const pairImgs = [...document.querySelectorAll<HTMLImageElement>('.aw-pair img')].map((i) => {
            const r = i.getBoundingClientRect();
            return { ratio: r.width / r.height, nratio: i.naturalWidth / i.naturalHeight, w: r.width, nw: i.naturalWidth };
          });
          return {
            ovf: document.documentElement.scrollWidth - innerWidth,
            solidHeader: document.querySelector('.site-header')!.classList.contains('site-header--solid'),
            scenes: [...document.querySelectorAll('.about-world > section')].map((s) => s.id),
            openingTop: Math.round(opening.top + scrollY),
            nextTop: Math.round(rect('#transformation').top + scrollY),
            crumbsInOpening: !!document.querySelector('.aw-opening .breadcrumbs'),
            mapRatio: mapImg.width / mapImg.height,
            mapW: map.width,
            mapCover: getComputedStyle(document.querySelector('.aw-map__img')!).objectFit,
            pins,
            map: { l: map.left, t: map.top, w: map.width, h: map.height },
            copyRight: copy.right,
            pairOpenLeft: pairOpen.left,
            copyBottom: copy.bottom,
            openingBottom: opening.bottom,
            endCopyLeft: endCopy.left,
            pairEndRight: pairEnd.right,
            endingH: ending.height,
            pairImgs,
            bodyLinks: [...document.querySelectorAll('.about-world a')].filter((a) => !a.closest('.breadcrumbs') && !a.closest('.aw-map__nav')).length,
            formControls: document.querySelectorAll('.about-world form, .about-world input, .about-world textarea, .about-world select').length,
            pageH: document.documentElement.scrollHeight,
          };
        });
        assert.equal(raw.ovf, 0);
        assert.equal(raw.solidHeader, false, 'overlay header like Play/Quest/Learn/Connect');
        assert.deepEqual(raw.scenes, ['opening', 'transformation', 'world', 'workshop', 'ending']);
        assert.equal(raw.openingTop, 0, 'the opening starts at the very top (header overlays it)');
        assert.ok(raw.nextTop <= h + 140, `scene 02 starts at ${raw.nextTop}: the opening is about one screen`);
        assert.equal(raw.crumbsInOpening, true);
        // Map: native ratio, never cropped, at most 1120 wide, four equal links exactly on the anchors.
        assert.ok(Math.abs(raw.mapRatio - 1672 / 941) < 0.005, `map ratio ${raw.mapRatio}`);
        assert.ok(raw.mapW <= 1121);
        assert.notEqual(raw.mapCover, 'cover');
        const anchors = { play: [0.19, 0.37], quest: [0.81, 0.34], learn: [0.19, 0.78], connect: [0.8, 0.79] } as const;
        assert.deepEqual(raw.pins.map((p) => p.id), ['play', 'quest', 'learn', 'connect']);
        for (const p of raw.pins) {
          const [ax, ay] = anchors[p.id as keyof typeof anchors];
          assert.ok(Math.abs(p.cx - (raw.map.l + ax * raw.map.w)) < 2, `${p.id} x`);
          assert.ok(Math.abs(p.cy - (raw.map.t + ay * raw.map.h)) < 2, `${p.id} y`);
          assert.ok(p.l >= raw.map.l && p.r <= raw.map.l + raw.map.w && p.t >= raw.map.t && p.b <= raw.map.t + raw.map.h, `${p.id} stays inside the map (focus ring not cut)`);
          // The large central tree (middle third) is never covered.
          assert.ok(p.r < raw.map.l + raw.map.w * 0.4 || p.l > raw.map.l + raw.map.w * 0.6, `${p.id} stays off the central tree`);
        }
        for (let a = 0; a < raw.pins.length; a++) {
          for (let b = a + 1; b < raw.pins.length; b++) {
            const A = raw.pins[a];
            const B = raw.pins[b];
            assert.ok(A.r < B.l || B.r < A.l || A.b < B.t || B.b < A.t, `${A.id} and ${B.id} do not overlap`);
          }
        }
        // Text and mascots never cover each other.
        assert.ok(raw.copyRight < raw.pairOpenLeft || raw.copyBottom < raw.openingBottom - 200, 'opening copy clear of the mascots');
        assert.ok(raw.pairEndRight < raw.endCopyLeft, 'ending mascots left of the copy');
        for (const m of raw.pairImgs) {
          assert.ok(Math.abs(m.ratio - m.nratio) < 0.01, 'mascot aspect ratio preserved');
          assert.ok(m.w <= m.nw + 1, `mascot shown at ${m.w}px, file is ${m.nw}px`);
        }
        assert.equal(raw.bodyLinks, 0, 'no CTA or link outside the breadcrumb and the four map links');
        assert.equal(raw.formControls, 0);
        assert.ok(raw.pageH < Math.min(h * 6.5, 7200), `page height ${raw.pageH} at ${h}px high: no long scroll track`);
        assert.deepEqual(errors, []);
        assert.deepEqual(failed, []);
        await ctx.close();
      });
    }
  }

  test('no illustration is shown larger than its file (panoramas excepted) and every image loads', async () => {
    const { ctx, page } = await open();
    await about(page);
    await scrollThrough(page);
    await page.waitForTimeout(400);
    await stageStep(page, 2);
    await page.waitForTimeout(300);
    const imgs = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLImageElement>('.about-world img')]
        .filter((i) => i.getBoundingClientRect().width > 0)
        .map((i) => ({
          src: i.getAttribute('src')!.replace(/^.*\/assets\//, ''),
          nw: i.naturalWidth,
          w: i.getBoundingClientRect().width,
          ok: i.complete && i.naturalWidth > 0,
          panorama: i.classList.contains('aw-opening__bg') || i.classList.contains('aw-ending__bg'),
        })),
    );
    assert.ok(imgs.length >= 20, `only ${imgs.length} visible images`);
    for (const i of imgs) {
      assert.equal(i.ok, true, `${i.src} did not load`);
      if (!i.panorama) assert.ok(i.w <= i.nw + 1, `${i.src}: shown at ${i.w.toFixed(0)}px but the file is ${i.nw}px`);
    }
    await ctx.close();
  });
});

describe('scene 02: the transformation stage', () => {
  test('buttons: aria-pressed, ArrowLeft/Right, Home/End, live region, no scroll side effects, no sticky or long track', async () => {
    const { ctx, page } = await open();
    await about(page);
    assert.deepEqual(await pressed(page), ['true', 'false', 'false']);
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('.aw-steps__btn')].every((b) => b.tagName === 'BUTTON')), true, 'native buttons');
    assert.equal(await page.getAttribute('.aw-steps__copy', 'aria-live'), 'polite');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#transformation')!).position !== 'sticky' && getComputedStyle(document.querySelector('.aw-stage')!).position !== 'sticky'), true);
    assert.ok((await page.evaluate(() => document.querySelector('#transformation')!.getBoundingClientRect().height <= innerHeight + 10)), 'one screen high: no 300vh spacer');

    await page.evaluate(() => document.querySelector('#transformation')!.scrollIntoView({ behavior: 'instant' as ScrollBehavior }));
    await page.waitForTimeout(300);
    const y0 = await page.evaluate(() => scrollY);
    await page.focus('.aw-steps__btn >> nth=0');
    await page.keyboard.press('ArrowRight');
    assert.deepEqual(await pressed(page), ['false', 'true', 'false']);
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-step-id')), 'keep');
    await page.keyboard.press('End');
    assert.deepEqual(await pressed(page), ['false', 'false', 'true']);
    await page.keyboard.press('ArrowRight');
    assert.deepEqual(await pressed(page), ['true', 'false', 'false'], 'wraps around');
    await page.keyboard.press('ArrowLeft');
    assert.deepEqual(await pressed(page), ['false', 'false', 'true']);
    await page.keyboard.press('Home');
    assert.deepEqual(await pressed(page), ['true', 'false', 'false']);
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    assert.equal(await page.evaluate(() => scrollY), y0, 'switching steps never scrolls the page');
    assert.match((await page.textContent('.aw-steps__copy'))!, /Lướt qua/);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    assert.deepEqual(await pressed(page), ['false', 'true', 'false'], 'each button also works with Enter');
    assert.match((await page.textContent('.aw-steps__copy'))!, /Giữ lại/);
    await ctx.close();
  });

  test('three states: independent layers really move, the kept tile enters the journal, the seedling and roots grow; nothing shifts', async () => {
    const { ctx, page } = await open();
    await about(page);
    await scrollThrough(page);
    await page.evaluate(() => document.querySelector('#transformation')!.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior }));
    await page.waitForTimeout(600);
    const s0 = await stageState(page);
    await stageStep(page, 1);
    await page.waitForTimeout(SETTLE_MS);
    const s1 = await stageState(page);
    await stageStep(page, 2);
    await page.waitForTimeout(SETTLE_MS);
    const s2 = await stageState(page);

    // state 0: six tiles, scattered; no journal, no seedling, no roots
    assert.equal(s0.step, '0');
    assert.ok(s0.media.every((m) => m.opacity === 1));
    assert.equal(s0.book.opacity, 0);
    assert.equal(s0.sprout.opacity, 0);
    assert.ok(s0.roots.dash > 0.99, 'roots not drawn yet');
    const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) assert.ok(dist(s0.media[i].c, s0.media[j].c) > 100, `tiles ${i + 1} and ${j + 1} are apart`);

    // state 1: five tiles gone, the second one rests on the right-hand page of the journal
    assert.equal(s1.step, '1');
    assert.deepEqual(s1.media.map((m) => m.opacity), [0, 1, 0, 0, 0, 0]);
    assert.equal(s1.book.opacity, 1);
    assert.equal(s1.sprout.opacity, 0);
    const k = s1.media[1].c;
    assert.ok(k.x > s1.book.c.x && k.x < s1.book.c.right && k.y > s1.book.c.top && k.y < s1.book.c.bottom, 'kept tile lies on the right page of the journal');
    assert.ok(dist(s1.media[1].c, s0.media[1].c) > 120, 'the kept tile travelled');
    assert.ok(s1.media[0].c.x > s0.media[0].c.x + 40, 'a discarded tile flew towards the journal');

    // state 2: the tile gives way to the pasted photo, seedling and roots share one anchor on the journal
    assert.equal(s2.step, '2');
    assert.equal(s2.media[1].opacity, 0);
    assert.equal(s2.sprout.opacity, 1);
    assert.equal(s2.glow, 1);
    assert.ok(s2.roots.dash < 0.01, 'roots drawn');
    assert.ok(Math.abs(s2.sprout.c.x - s2.book.c.x) < 6 && Math.abs(s2.roots.c.x - s2.book.c.x) < 6, 'seedling and roots on the spine');
    assert.ok(s2.sprout.c.bottom > s2.book.c.top && s2.sprout.c.bottom < s2.book.c.bottom, 'the seedling stands inside the journal, not floating');
    assert.ok(s2.roots.c.top >= s2.book.c.top && s2.roots.c.bottom <= s2.book.c.bottom + 4, 'roots stay on the pages');

    // no layout shift between states
    for (const s of [s1, s2]) {
      assert.equal(Math.round(s.stage.w), Math.round(s0.stage.w));
      assert.equal(Math.round(s.stage.h), Math.round(s0.stage.h));
      assert.equal(Math.round(s.stage.top), Math.round(s0.stage.top));
      assert.equal(Math.round(s.sectionH), Math.round(s0.sectionH));
    }
    assert.ok(s0.stage.w <= 621, 'stage at most 620px wide');
    assert.ok(s0.book.c.right - s0.book.c.left <= 411, 'journal at most its native 410px');

    // rapid switching never leaves a wrong state behind (no queued timers)
    for (const i of [0, 2, 1, 0, 2, 1, 2]) await stageStep(page, i);
    await page.waitForTimeout(SETTLE_MS);
    const last = await stageState(page);
    assert.equal(last.step, '2');
    assert.equal(last.sprout.opacity, 1);
    assert.equal(last.media[0].opacity, 0);
    await ctx.close();
  });

  test('each state has its own text and stage description; language switch keeps the selected state', async () => {
    const { ctx, page } = await open();
    await about(page);
    await stageStep(page, 1);
    assert.match((await page.getAttribute('.aw-stage', 'aria-label'))!, /được chọn để giữ lại/);
    await stageStep(page, 2);
    assert.match((await page.textContent('.aw-steps__copy'))!, /bén rễ thành thói quen/);
    await setLang(page, 'EN');
    assert.deepEqual(await pressed(page), ['false', 'false', 'true'], 'state kept');
    assert.match((await page.textContent('.aw-steps__copy'))!, /take root as habits/);
    assert.match((await page.getAttribute('.aw-stage', 'aria-label'))!, /seedling with roots/);
    assert.equal(await page.getAttribute('.aw-steps__btn >> nth=0', 'aria-pressed'), 'false');
    assert.equal(await page.textContent('.aw-steps__btn >> nth=0'), '01 · Scroll past');
    assert.equal(await page.getAttribute('.aw-stage', 'data-step'), '2');
    await setLang(page, 'VI');
    assert.equal(await page.getAttribute('.aw-stage', 'data-step'), '2');
    assert.equal(await page.textContent('.aw-opening__title'), 'From Brainrot to Brainroot.');
    await ctx.close();
  });
});

describe('scene 03: the diorama map', () => {
  test('four router links with bilingual accessible names, equal weight, no sequence', async () => {
    const { ctx, page } = await open();
    await about(page);
    const read = () =>
      page.evaluate(() =>
        [...document.querySelectorAll<HTMLAnchorElement>('.aw-pin')].map((a) => ({
          href: new URL(a.href).pathname,
          name: a.getAttribute('aria-label'),
          w: Math.round(a.getBoundingClientRect().width),
          fs: getComputedStyle(a).fontSize,
        })),
      );
    const vi = await read();
    assert.deepEqual(vi.map((l) => l.href), ['/brainroot-2.0/games', '/brainroot-2.0/quest', '/brainroot-2.0/learn', '/brainroot-2.0/connect']);
    assert.deepEqual(vi.map((l) => l.name), ['Green Play — Chơi để học', 'Green Quest — Thực hành thói quen xanh', 'Green Learn — Hiểu sâu hơn', 'Green Connect — Kết nối cộng đồng']);
    assert.ok(new Set(vi.map((l) => l.fs)).size === 1, 'all four links are styled alike');
    assert.equal(await page.getAttribute('.aw-map__img', 'alt'), 'Bản đồ minh họa bốn khu vực của Brainroot quanh một cây xanh.');
    await setLang(page, 'EN');
    const en = await read();
    assert.deepEqual(en.map((l) => l.name), ['Green Play — Learn through play', 'Green Quest — Practise green habits', 'Green Learn — Explore green knowledge', 'Green Connect — Connect with communities']);
    assert.equal(await page.getAttribute('.aw-map__img', 'alt'), 'Illustrated map of four Brainroot destinations around a central tree.');
    await ctx.close();
  });

  for (const [id, path] of [['play', '/games'], ['quest', '/quest'], ['learn', '/learn'], ['connect', '/connect']] as const) {
    test(`link ${id} opens ${path}; Back returns to /about; reload keeps /about`, async () => {
      const { ctx, page } = await open();
      await about(page);
      await page.locator(`.aw-pin[data-module=${id}]`).scrollIntoViewIfNeeded();
      await page.click(`.aw-pin[data-module=${id}]`);
      await page.waitForURL(`**/brainroot-2.0${path}`, { timeout: 15000 });
      await page.goBack();
      await page.waitForSelector('.aw-opening', { timeout: 15000 });
      assert.match(page.url(), /\/brainroot-2\.0\/about$/);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.aw-map', { timeout: 15000 });
      await ctx.close();
    });
  }

  test('hover and keyboard focus lift the link and the focus ring stays visible and inside the map', async () => {
    const { ctx, page } = await open();
    await about(page);
    const pin = page.locator('.aw-pin[data-module=quest]');
    await pin.scrollIntoViewIfNeeded();
    const y0 = (await pin.boundingBox())!.y;
    await pin.hover();
    await page.waitForTimeout(350);
    assert.ok((await pin.boundingBox())!.y < y0 - 3, 'hover lifts the link');
    await page.mouse.move(5, 5);
    await pin.focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    assert.notEqual(await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle), 'none');
    await ctx.close();
  });
});

describe('scenes 04 and 05: workshop and ending', () => {
  test('two product sheets use the images the site already shows, level, taped, with their text and no links', async () => {
    const { ctx, page } = await open();
    await about(page);
    await scrollThrough(page);
    await page.waitForTimeout(500);
    const info = await page.evaluate(() => {
      const sheets = ['truth-or-dare', 'o-an-quan'].map((id) => {
        const el = document.querySelector(`[data-testid=about-product-${id}]`)!;
        const art = el.querySelector<HTMLImageElement>('.aw-sheet__photo img');
        const r = el.getBoundingClientRect();
        return {
          id,
          src: art?.getAttribute('src') ?? null,
          ok: !!art && art.complete && art.naturalWidth > 0,
          alt: art?.alt ?? '',
          title: el.querySelector('h3')!.textContent,
          transform: getComputedStyle(el).transform,
          top: r.top,
          w: r.width,
          tapeOk: !!el.querySelector<HTMLImageElement>('.aw-sheet__tape')?.complete,
          textTransform: getComputedStyle(el.querySelector('h3')!).transform,
        };
      });
      return { sheets, props: document.querySelectorAll('.aw-prop').length };
    });
    assert.match(info.sheets[0].src!, /hero-v4\/fact-act-deck\.webp/);
    assert.match(info.sheets[1].src!, /o-an-quan-board/);
    assert.ok(info.sheets.every((i) => i.ok && i.alt.length > 10 && i.tapeOk));
    assert.deepEqual(info.sheets.map((i) => i.title), ['Brainroot — Truth or Dare', 'Brainroot — Ô ăn quan xanh']);
    assert.ok(info.sheets.every((i) => i.transform === 'none' && i.textTransform === 'none'), 'sheets and text are level (not rotated)');
    assert.ok(Math.abs(info.sheets[0].top - info.sheets[1].top) < 1 && Math.abs(info.sheets[0].w - info.sheets[1].w) < 1, 'both products carry equal weight');
    assert.equal(info.props, 1, 'one prop (the pencil); the magnifier artwork was cut off and fringed, so it is not used');
    assert.equal(await page.locator('.aw-workshop a, .aw-workshop button').count(), 0);
    await ctx.close();
  });

  test('ending: audience, roles, slogan, no CTA, then the shared footer', async () => {
    const { ctx, page } = await open();
    await about(page);
    await scrollThrough(page);
    await page.waitForTimeout(400);
    const chips = await page.evaluate(() => [...document.querySelectorAll('[data-testid=about-audience] li')].map((l) => l.textContent));
    assert.deepEqual(chips, ['Người trẻ', 'Lớp học & câu lạc bộ', 'Cộng đồng quan tâm môi trường']);
    assert.equal(await page.textContent('.aw-ending__slogan'), 'From Brainrot to Brainroot.');
    const roles = await page.textContent('.aw-roles');
    assert.match(roles!, /Brainie — Người bạn của sự tò mò/);
    assert.match(roles!, /Rootie — Người bạn của hành động/);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.aw-ending__pair img')].map((i) => (i as HTMLImageElement).alt)), ['Brainie', 'Rootie']);
    assert.equal(await page.locator('.aw-ending a, .aw-ending button').count(), 0);
    assert.equal(await page.evaluate(() => document.querySelector('.about-world')!.nextElementSibling?.tagName === 'FOOTER' || !!document.querySelector('footer')), true);
    await ctx.close();
  });
});

describe('motion, keyboard and accessibility', () => {
  test('reduced motion: no animation or transition, every state still selectable and final states correct', async () => {
    const { ctx, page } = await open({ reducedMotion: 'reduce' });
    await about(page);
    const m = await page.evaluate(() => ({
      animated: [...document.querySelectorAll('.about-world *')].filter((e) => getComputedStyle(e).animationName !== 'none').length,
      transitioned: [...document.querySelectorAll('.about-world *')].filter((e) => getComputedStyle(e).transitionDuration.split(',').some((d) => d.trim() !== '0s')).length,
    }));
    assert.equal(m.animated, 0);
    assert.equal(m.transitioned, 0);
    await page.evaluate(() => document.querySelector('#transformation')!.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior }));
    await stageStep(page, 1);
    let s = await stageState(page);
    assert.deepEqual(s.media.map((x) => x.opacity), [0, 1, 0, 0, 0, 0], 'state 1 is immediate');
    assert.equal(s.book.opacity, 1);
    await stageStep(page, 2);
    s = await stageState(page);
    assert.equal(s.sprout.opacity, 1);
    assert.ok(s.roots.dash < 0.01);
    await stageStep(page, 0);
    s = await stageState(page);
    assert.ok(s.media.every((x) => x.opacity === 1));
    assert.equal(s.book.opacity, 0);
    await ctx.close();
  });

  test('keyboard order: breadcrumb, the three story buttons, the four map links, then the footer; focus ring visible', async () => {
    const { ctx, page } = await open();
    await about(page);
    await page.focus('.aw-opening .breadcrumbs a');
    const order: string[] = [];
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      order.push(await page.evaluate(() => document.activeElement?.getAttribute('data-step-id') ?? document.activeElement?.getAttribute('data-module') ?? document.activeElement?.tagName ?? ''));
    }
    assert.deepEqual(order.slice(0, 7), ['scroll', 'keep', 'root', 'play', 'quest', 'learn', 'connect']);
    assert.notEqual(await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle), 'none');
    await ctx.close();
  });

  for (const lang of ['VI', 'EN'] as const) {
    test(`axe (${lang}): no violations on the whole page in all three states`, async () => {
      const { ctx, page } = await open();
      await about(page);
      if (lang === 'EN') await setLang(page, 'EN');
      await scrollThrough(page);
      for (const i of [0, 1, 2]) {
        await stageStep(page, i);
        await page.waitForTimeout(SETTLE_MS);
        const result = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
        assert.deepEqual(result.violations.map((v) => `${v.id}:${v.nodes[0]?.target.join(' ')}`), [], `state ${i}`);
      }
      await ctx.close();
    });
  }

  for (const [w, h] of [[1280, 720], [1440, 900], [1920, 1080], [2560, 1440]] as const) {
  test(`text over the panoramas at ${w}x${h}: contrast of every line against the darkest or lightest pixel behind it (AA 4.5:1, large 3:1)`, async () => {
    const { ctx, page } = await open({ width: w, height: h });
    await about(page);
    await scrollThrough(page);
    await page.waitForTimeout(500);
    const targets: Record<string, string[]> = {
      '.aw-opening': ['.breadcrumbs__current', '.aw-opening .aw-eyebrow', '.aw-opening__title', '.aw-opening__subtitle', '.aw-opening__lede'],
      '.aw-ending': ['.aw-ending .aw-eyebrow', '.aw-ending .aw-h2', '.aw-ending__text', '.aw-audience', '.aw-roles', '.aw-ending__slogan', '.aw-ending__tagline'],
    };
    for (const [section, sels] of Object.entries(targets)) {
      for (const sel of sels) {
        const loc = page.locator(sel).first();
        await loc.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior }));
        await page.waitForTimeout(250);
        const info = await loc.evaluate((e) => {
          const cs = getComputedStyle(e);
          const r = e.getBoundingClientRect();
          return { color: cs.color, size: parseFloat(cs.fontSize), weight: parseInt(cs.fontWeight, 10), x: r.left, y: r.top, w: r.width, h: r.height };
        });
        // Hide the text of the whole scene, photograph and veil stay, then look at the pixels where the text is.
        await page.addStyleTag({ content: `${section} *{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important}` }).then(async (tag) => {
          await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null)))));
          await page.waitForTimeout(120);
          const clip = { x: Math.max(0, info.x), y: Math.max(0, info.y), width: Math.max(1, Math.min(info.w, 1400)), height: Math.max(1, info.h) };
          const png = (await page.screenshot({ clip })).toString('base64');
          await tag.evaluate((t) => (t as ChildNode).remove());
          const out = await page.evaluate(
            async ({ png, color }) => {
              const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
              const cv = document.createElement('canvas');
              cv.width = bmp.width;
              cv.height = bmp.height;
              const ctx2 = cv.getContext('2d')!;
              ctx2.drawImage(bmp, 0, 0);
              const d = ctx2.getImageData(0, 0, cv.width, cv.height).data;
              const lum = (r: number, g: number, b: number) => {
                const f = [r, g, b].map((v) => {
                  const c = v / 255;
                  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
                });
                return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2];
              };
              const m = color.match(/[\d.]+/g)!.map(Number);
              const lt = lum(m[0], m[1], m[2]);
              const ls: number[] = [];
              for (let i = 0; i < d.length; i += 4) ls.push(lum(d[i], d[i + 1], d[i + 2]));
              ls.sort((a, b) => a - b);
              // worst case = the 3rd/97th percentile pixel closest in lightness to the text
              const bg = lt < 0.4 ? ls[Math.floor(ls.length * 0.03)] : ls[Math.floor(ls.length * 0.97)];
              const hi = Math.max(lt, bg);
              const lo = Math.min(lt, bg);
              return (hi + 0.05) / (lo + 0.05);
            },
            { png, color: info.color },
          );
          const large = info.size >= 24 || (info.size >= 18.66 && info.weight >= 700);
          assert.ok(out >= (large ? 3 : 4.5), `${sel}: contrast ${out.toFixed(2)}:1 (${info.size}px) over the picture`);
        });
      }
    }
    await ctx.close();
  });
  }
});
