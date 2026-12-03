/**
 * Homepage browser tests (Four Gateways #worlds and Growth Journey #about). Run with `npm run test:e2e`
 * (own Vite dev server on port 5191 + Playwright Chromium). Axe cannot judge text over images, so label contrast is measured from pixels.
 */
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { AxeBuilder } from '@axe-core/playwright';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { createServer, type ViteDevServer } from 'vite';

const PORT = 5191;
const BASE = `http://localhost:${PORT}/brainroot-2.0`;
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'];
const VIEWPORTS: readonly (readonly [number, number])[] = [
  [1280, 720],
  [1440, 900],
  [1920, 1080],
  [2560, 1440],
];
const ROUTES = [
  ['games', '/games'],
  ['quest', '/quest'],
  ['learn', '/learn'],
  ['connect', '/connect'],
] as const;

let server: ViteDevServer;
let browser: Browser;

before(async () => {
  server = await createServer({ server: { port: PORT, strictPort: true }, logLevel: 'silent' });
  await server.listen();
  browser = await chromium.launch();
  const warm = await browser.newPage();
  for (const route of ['/', '/games', '/about']) {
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

const home = async (page: Page) => {
  for (let attempt = 1; ; attempt++) {
    try {
      await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 12000 });
      await page.waitForSelector('#worlds .home-gateway', { timeout: 12000 });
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
      scrollTo({ top: y, left: 0, behavior: 'instant' as ScrollBehavior });
      await new Promise((r) => setTimeout(r, 90));
    }
    // The site uses smooth scrolling: an animated scrollTo(0, 0) would still be running while the next step scrolls to a
    // gateway, so the measured box could leave the viewport. Jump instantly and wait until the page really sits at the top.
    scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    for (let i = 0; i < 40 && scrollY !== 0; i++) await new Promise((r) => setTimeout(r, 25));
  });
const toView = (page: Page, sel: string) =>
  page.locator(sel).first().evaluate(async (e) => {
    e.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
    // wait until the scroll position is stable for 3 frames (no animation still running)
    let last = -1;
    let stable = 0;
    for (let i = 0; i < 60 && stable < 3; i++) {
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      stable = scrollY === last ? stable + 1 : 0;
      last = scrollY;
    }
  });

describe('Homepage: Four Gateways and Growth Journey', () => {
  for (const [w, h] of VIEWPORTS) {
    for (const lang of ['VI', 'EN'] as const) {
      test(`layout at ${w}x${h} ${lang}: no overflow, four equal 9:4 gateways, native-size images, 2:1 panorama, one /about link`, async () => {
        const { ctx, page, errors, failed } = await open({ width: w, height: h });
        await home(page);
        if (lang === 'EN') await setLang(page, 'EN');
        await scrollThrough(page);
        await page.waitForTimeout(400);
        const m = await page.evaluate(() => {
          const box = (e: Element) => {
            const r = e.getBoundingClientRect();
            return { w: r.width, h: r.height, x: r.left, y: r.top };
          };
          const gateways = [...document.querySelectorAll('#worlds .home-gateway')];
          const growthImg = document.querySelector('#about .home-growth__art') as HTMLImageElement;
          const learnImg = document.querySelector('#worlds [data-gateway="learn"] img') as HTMLImageElement;
          const aboutLinks = [...document.querySelectorAll('#about a')].map((a) => a.getAttribute('href'));
          return {
            overflow: document.documentElement.scrollWidth - innerWidth,
            gateways: gateways.map(box),
            hrefs: gateways.map((g) => g.getAttribute('href')),
            growth: box(growthImg),
            growthNatural: [growthImg.naturalWidth, growthImg.naturalHeight],
            learn: box(learnImg),
            learnNatural: learnImg.naturalWidth,
            aboutLinks,
            aboutButtons: document.querySelectorAll('#about button').length,
            oldCards: document.querySelectorAll('.garden-window-card, .about__visual, .gp-journey').length,
            featured: document.querySelectorAll('.featured-green-play, [class*="featured-gp"]').length,
            nested: document.querySelectorAll('#worlds a a, #worlds a button, #about a a, #about a button').length,
            headings: [...document.querySelectorAll('#worlds-heading, #about-heading')].map((e) => e.textContent),
            alt: growthImg.alt,
            tabIndex: ['worlds', 'about'].map((id) => document.getElementById(id)!.getAttribute('tabindex')),
            scenesAlt: gateways.map((g) => g.querySelector('img')!.getAttribute('alt')),
          };
        });
        assert.ok(m.overflow <= 0, `horizontal overflow ${m.overflow}`);
        assert.equal(m.gateways.length, 4);
        const g0 = m.gateways[0];
        for (const g of m.gateways) {
          assert.ok(Math.abs(g.w - g0.w) < 1 && Math.abs(g.h - g0.h) < 1, 'four gateways have the same size');
          assert.ok(Math.abs(g.w / g.h - 9 / 4) < 0.02, `ratio 9:4, got ${(g.w / g.h).toFixed(3)}`);
        }
        assert.ok(m.gateways[1].x > m.gateways[0].x && Math.abs(m.gateways[1].y - m.gateways[0].y) < 1, '2x2: second card is right of the first');
        assert.ok(m.gateways[2].y > m.gateways[0].y + g0.h - 1 && Math.abs(m.gateways[2].x - m.gateways[0].x) < 1, '2x2: third card is below the first');
        assert.ok(g0.w <= 669.5, `gateway card ${g0.w}px is within the native width of the Learn image (669px)`);
        assert.ok(m.learn.w * 1.035 <= m.learnNatural + 0.5, 'Learn image is never enlarged past its native 770px, even on hover');
        assert.deepEqual(m.hrefs.map((x) => x?.replace('/brainroot-2.0', '')), ROUTES.map((r) => r[1]));
        assert.ok(Math.abs(m.growth.w / m.growth.h - 2) < 0.01, 'panorama stays 2:1');
        assert.ok(m.growth.w <= 1774.5, `panorama ${m.growth.w}px <= 1774px native`);
        assert.deepEqual(m.growthNatural, [1774, 887]);
        assert.deepEqual(m.aboutLinks.map((x) => x?.replace('/brainroot-2.0', '')), ['/about'], 'exactly one link, to /about');
        assert.equal(m.aboutButtons, 0, 'no stage buttons in Growth Journey');
        assert.equal(m.oldCards, 0, 'old garden windows and 5-stage graphic are gone');
        assert.equal(m.featured, 0, 'FeaturedGreenPlaySection is not restored');
        assert.equal(m.nested, 0, 'no nested interactive elements');
        assert.deepEqual(m.tabIndex, ['-1', '-1']);
        assert.ok(m.scenesAlt.every((a) => a === ''), 'scene images are decorative (the link text names the gateway)');
        assert.ok(m.alt.length > 60, 'growth image has a full description');
        assert.equal(m.headings[0], lang === 'VI' ? 'Bốn cánh cửa, một thế giới xanh.' : 'Four gateways, one greener world.');
        assert.equal(m.headings[1], lang === 'VI' ? 'Những thay đổi lớn bắt đầu từ những điều nhỏ.' : 'Big changes begin with small things.');
        assert.deepEqual(errors, []);
        assert.deepEqual(failed, []);
        await ctx.close();
      });
    }
  }

  test('Hero is unchanged in structure and the Hero CTA lands on #worlds (the scroll hint was removed by PO)', async () => {
    const { ctx, page } = await open();
    await home(page);
    const hero = await page.evaluate(() => ({
      cta: document.querySelector('.hero a[href="#worlds"], a.hero__cta[href="#worlds"], a[href="#worlds"]')?.textContent?.trim(),
      mascots: document.querySelectorAll('.hero img[src*="brainie"], .hero img[src*="rootie"], img[src*="brainie"], img[src*="rootie"]').length,
    }));
    assert.ok(hero.cta && hero.cta.length > 0, 'Hero CTA to #worlds exists');
    assert.ok(hero.mascots >= 2, 'Brainie and Rootie are still in the Hero');
    assert.equal(await page.locator('.scroll-hint').count(), 0, 'the Hero scroll hint is gone');
    await page.locator('a[href="#worlds"]').first().click();
    await page.waitForTimeout(1500);
    const top = await page.evaluate(() => document.getElementById('worlds')!.getBoundingClientRect().top);
    assert.ok(top > -5 && top < 400, `#worlds is brought into view (top ${top})`);
    assert.equal(new URL(page.url()).hash, '#worlds');
    await ctx.close();
  });

  for (const [id, route] of ROUTES) {
    test(`gateway ${id}: one click opens ${route} (VI and EN), Back returns to the Homepage, reload keeps the route`, async () => {
      const { ctx, page } = await open();
      await home(page);
      for (const lang of ['VI', 'EN'] as const) {
        if (lang === 'EN') await setLang(page, 'EN');
        await toView(page, `[data-gateway="${id}"]`);
        await page.click(`[data-gateway="${id}"]`);
        await page.waitForURL(`**/brainroot-2.0${route}`, { timeout: 15000 });
        await page.goBack();
        await page.waitForSelector('#worlds .home-gateway');
        assert.equal(new URL(page.url()).pathname, '/brainroot-2.0/');
      }
      await toView(page, `[data-gateway="${id}"]`);
      await page.click(`[data-gateway="${id}"]`);
      await page.waitForURL(`**/brainroot-2.0${route}`);
      await page.reload({ waitUntil: 'domcontentloaded' });
      assert.equal(new URL(page.url()).pathname, `/brainroot-2.0${route}`);
      await ctx.close();
    });
  }

  test('Growth link opens /about, Enter works, Back returns', async () => {
    const { ctx, page } = await open();
    await home(page);
    await toView(page, '.home-growth__link');
    await page.focus('.home-growth__link');
    await page.keyboard.press('Enter');
    await page.waitForURL('**/brainroot-2.0/about');
    await page.waitForSelector('.about-world');
    await page.goBack();
    await page.waitForSelector('#about .home-growth__link');
    await ctx.close();
  });

  test('keyboard: Tab order is the four gateways in reading order, then the About link, each with a visible focus ring', async () => {
    const { ctx, page } = await open();
    await home(page);
    await toView(page, '#worlds-heading');
    await page.evaluate(() => (document.querySelector('#worlds-heading') as HTMLElement).setAttribute('tabindex', '-1'));
    await page.focus('#worlds-heading');
    const seen: string[] = [];
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Tab');
      const info = await page.evaluate(() => {
        const a = document.activeElement as HTMLElement;
        const cs = getComputedStyle(a);
        return { id: a.getAttribute('data-gateway') ?? (a.classList.contains('home-growth__link') ? 'about' : a.tagName), outline: cs.outlineStyle, width: parseFloat(cs.outlineWidth) };
      });
      seen.push(info.id);
      assert.equal(info.outline, 'solid');
      assert.ok(info.width >= 3, 'focus ring is at least 3px');
    }
    assert.deepEqual(seen, ['games', 'quest', 'learn', 'connect', 'about']);
    await ctx.close();
  });

  test('hover and focus: zoom <= 1.035, arrow nudges, and nothing moves in the layout', async () => {
    const { ctx, page } = await open();
    await home(page);
    await toView(page, '[data-gateway="games"]');
    const snap = () =>
      page.evaluate(() => ({
        cards: [...document.querySelectorAll('.home-gateway')].map((e) => {
          const r = e.getBoundingClientRect();
          return [r.left, r.top, r.width, r.height].map(Math.round);
        }),
        height: document.documentElement.scrollHeight,
      }));
    const before = await snap();
    await page.hover('[data-gateway="quest"]');
    await page.waitForTimeout(700);
    const hov = await page.evaluate(() => {
      const m = new DOMMatrix(getComputedStyle(document.querySelector('[data-gateway="quest"] img')!).transform);
      const a = new DOMMatrix(getComputedStyle(document.querySelector('[data-gateway="quest"] .home-gateway__arrow')!).transform);
      return { scale: m.a, ax: a.e, ay: a.f };
    });
    assert.ok(hov.scale > 1 && hov.scale <= 1.0351, `hover scale ${hov.scale}`);
    assert.ok(hov.ax > 0 && hov.ay < 0, 'arrow moves up-right');
    assert.deepEqual(await snap(), before, 'hover does not shift layout');
    await page.mouse.move(0, 0);
    await page.focus('[data-gateway="learn"]');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await page.waitForTimeout(700);
    const foc = await page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('[data-gateway="learn"] img')!).transform).a);
    assert.ok(foc > 1 && foc <= 1.0351, `focus scale ${foc}`);
    assert.deepEqual(await snap(), before, 'focus does not shift layout');
    await ctx.close();
  });

  test('reduced motion: no transform and no transition on hover or focus', async () => {
    const { ctx, page } = await open({ reducedMotion: 'reduce' });
    await home(page);
    await toView(page, '[data-gateway="games"]');
    await page.hover('[data-gateway="games"]');
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => {
      const img = getComputedStyle(document.querySelector('[data-gateway="games"] img')!);
      const arrow = getComputedStyle(document.querySelector('[data-gateway="games"] .home-gateway__arrow')!);
      return { imgT: img.transform, imgD: img.transitionDuration, arrowT: arrow.transform, arrowD: arrow.transitionDuration };
    });
    assert.ok(r.imgT === 'none' || r.imgT === 'matrix(1, 0, 0, 1, 0, 0)');
    assert.ok(r.arrowT === 'none' || r.arrowT === 'matrix(1, 0, 0, 1, 0, 0)');
    assert.equal(parseFloat(r.imgD), 0);
    assert.equal(parseFloat(r.arrowD), 0);
    await ctx.close();
  });

  for (const lang of ['VI', 'EN'] as const) {
    test(`axe (WCAG A/AA + best practice) on the Homepage, ${lang}`, async () => {
      const { ctx, page } = await open();
      await home(page);
      if (lang === 'EN') await setLang(page, 'EN');
      await scrollThrough(page);
      await page.waitForTimeout(500);
      const res = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
      assert.deepEqual(
        res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`),
        [],
      );
      await ctx.close();
    });
  }

  for (const [w, h] of VIEWPORTS) {
    for (const lang of ['VI', 'EN'] as const) {
      test(`label contrast over the scenes at ${w}x${h} ${lang}: title and description against the lightest pixel behind them, normal / hover / focus`, async () => {
        const { ctx, page } = await open({ width: w, height: h });
        await home(page);
        if (lang === 'EN') await setLang(page, 'EN');
        await scrollThrough(page);
        await page.waitForFunction(() => [...document.querySelectorAll('.home-gateway img')].every((i) => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth > 0));
        for (const state of ['normal', 'hover', 'focus'] as const) {
          for (const [id] of ROUTES) {
            await toView(page, `[data-gateway="${id}"]`);
            await page.waitForTimeout(350);
            await page.mouse.move(0, 0);
            await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
            if (state === 'hover') await page.hover(`[data-gateway="${id}"]`);
            if (state === 'focus') await page.focus(`[data-gateway="${id}"]`);
            await page.waitForTimeout(650);
            for (const part of ['.home-gateway__title', '.home-gateway__desc']) {
              const sel = `[data-gateway="${id}"] ${part}`;
              const info = await page.locator(sel).evaluate((e) => {
                const cs = getComputedStyle(e);
                const r = e.getBoundingClientRect();
                return { color: cs.color, size: parseFloat(cs.fontSize), weight: parseInt(cs.fontWeight, 10), x: r.left, y: r.top, w: r.width, h: r.height };
              });
              assert.ok(info.y >= 0 && info.y + info.h <= h, `${id} ${part} (${state}) sits inside the ${h}px viewport before sampling (y=${info.y}, h=${info.h})`);
              const tag = await page.addStyleTag({ content: `.home-gateway__title,.home-gateway__desc{color:transparent!important;text-shadow:none!important}` });
              await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null)))));
              await page.waitForTimeout(120);
              const clip = { x: Math.max(0, info.x), y: Math.max(0, info.y), width: Math.max(1, info.w), height: Math.max(1, info.h) };
              const png = (await page.screenshot({ clip })).toString('base64');
              await tag.evaluate((t) => (t as ChildNode).remove());
              const ratio = await page.evaluate(
                async ({ png, color }) => {
                  const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
                  const cv = document.createElement('canvas');
                  cv.width = bmp.width;
                  cv.height = bmp.height;
                  const c2 = cv.getContext('2d')!;
                  c2.drawImage(bmp, 0, 0);
                  const d = c2.getImageData(0, 0, cv.width, cv.height).data;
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
                  const bg = ls[Math.floor(ls.length * 0.97)];
                  return (lt + 0.05) / (bg + 0.05);
                },
                { png, color: info.color },
              );
              const large = info.size >= 24 || (info.size >= 18.66 && info.weight >= 700);
              assert.ok(ratio >= (large ? 3 : 4.5), `${id} ${part} (${state}): ${ratio.toFixed(2)}:1`);
            }
          }
        }
        await ctx.close();
      });
    }
  }

  for (const [w, h] of VIEWPORTS) {
    for (const lang of ['VI', 'EN'] as const) {
      test(`Growth copy over the panorama at ${w}x${h} ${lang}: text stays inside the picture and keeps AA contrast against the darkest pixel behind it`, async () => {
        const { ctx, page } = await open({ width: w, height: h });
        await home(page);
        if (lang === 'EN') await setLang(page, 'EN');
        await scrollThrough(page);
        await page.waitForFunction(() => (document.querySelector('.home-growth__art') as HTMLImageElement).complete);
        await toView(page, '.home-growth__scene');
        await page.waitForTimeout(400);
        const scene = await page.locator('.home-growth__scene').evaluate((e) => {
          const r = e.getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, h: r.height };
        });
        for (const sel of ['.home-growth__eyebrow', '.home-growth__heading', '.home-growth__mission']) {
          const info = await page.locator(sel).evaluate((e) => {
            const cs = getComputedStyle(e);
            const r = e.getBoundingClientRect();
            return { color: cs.color, size: parseFloat(cs.fontSize), weight: parseInt(cs.fontWeight, 10), x: r.left, y: r.top, w: r.width, h: r.height };
          });
          assert.ok(info.y >= scene.top && info.y + info.h <= scene.top + scene.h * 0.5, `${sel} sits in the upper half of the picture`);
          assert.ok(info.y >= 0 && info.y + info.h <= h, `${sel} sits inside the ${h}px viewport before sampling (y=${info.y}, h=${info.h})`);
          const tag = await page.addStyleTag({ content: '.home-growth__intro *{color:transparent!important}' });
          await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null)))));
          await page.waitForTimeout(120);
          const png = (await page.screenshot({ clip: { x: Math.max(0, info.x), y: Math.max(0, info.y), width: Math.max(1, info.w), height: Math.max(1, info.h) } })).toString('base64');
          await tag.evaluate((t) => (t as ChildNode).remove());
          const ratio = await page.evaluate(
            async ({ png, color }) => {
              const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
              const cv = document.createElement('canvas');
              cv.width = bmp.width;
              cv.height = bmp.height;
              const c2 = cv.getContext('2d')!;
              c2.drawImage(bmp, 0, 0);
              const d = c2.getImageData(0, 0, cv.width, cv.height).data;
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
              const bg = ls[Math.floor(ls.length * 0.03)];
              return (bg + 0.05) / (lt + 0.05);
            },
            { png, color: info.color },
          );
          const large = info.size >= 24 || (info.size >= 18.66 && info.weight >= 700);
          assert.ok(ratio >= (large ? 3 : 4.5), `${sel}: ${ratio.toFixed(2)}:1`);
        }
        const link = await page.locator('.home-growth__link').evaluate((e) => {
          const r = e.getBoundingClientRect();
          return { top: r.top, bottom: r.bottom };
        });
        assert.ok(link.top >= scene.top + scene.h * 0.6 && link.bottom <= scene.bottom, 'the About link sits on the lower part of the picture');
        await ctx.close();
      });
    }
  }

  test('images: lazy below the fold, native width/height attributes, CLS stays under 0.02 while the section images load', async () => {
    const { ctx, page } = await open();
    await page.addInitScript(() => {
      (window as unknown as { __cls: number }).__cls = 0;
      new PerformanceObserver((l) => {
        for (const e of l.getEntries() as unknown as { hadRecentInput: boolean; value: number }[]) if (!e.hadRecentInput) (window as unknown as { __cls: number }).__cls += e.value;
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await home(page);
    const attrs = await page.evaluate(() =>
      [...document.querySelectorAll('#worlds .home-gateway img, #about .home-growth__art')].map((i) => ({
        loading: i.getAttribute('loading'),
        w: i.getAttribute('width'),
        h: i.getAttribute('height'),
        decoding: i.getAttribute('decoding'),
      })),
    );
    assert.equal(attrs.length, 5);
    for (const a of attrs) {
      assert.equal(a.loading, 'lazy');
      assert.equal(a.decoding, 'async');
      assert.ok(a.w && a.h);
    }
    await scrollThrough(page);
    await page.waitForTimeout(1200);
    const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls);
    assert.ok(cls < 0.02, `CLS ${cls}`);
    await ctx.close();
  });
});
