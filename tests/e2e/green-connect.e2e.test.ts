/**
 * Green Connect browser tests. Run with `npm run test:e2e` (own Vite dev server on port 5189 + Playwright Chromium).
 * Axe scope: the whole /connect page except the hero photograph (WCAG 2.0/2.1 A+AA and best-practice rules), VI and EN,
 * plus the open detail dialog. Axe cannot judge colour contrast over the hero picture; hero legibility is checked by
 * bounding boxes and by eye.
 */
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { AxeBuilder } from '@axe-core/playwright';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { createServer, type ViteDevServer } from 'vite';

const PORT = 5189;
const BASE = `http://localhost:${PORT}/brainroot-2.0`;
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'];

let server: ViteDevServer;
let browser: Browser;

before(async () => {
  server = await createServer({ server: { port: PORT, strictPort: true }, logLevel: 'silent' });
  await server.listen();
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  await server?.close();
});

interface Session {
  readonly ctx: BrowserContext;
  readonly page: Page;
  readonly errors: string[];
}

async function open(opts: { width?: number; height?: number; reducedMotion?: 'reduce' | 'no-preference' } = {}): Promise<Session> {
  const ctx = await browser.newContext({
    viewport: { width: opts.width ?? 1440, height: opts.height ?? 900 },
    reducedMotion: opts.reducedMotion ?? 'no-preference',
  });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return { ctx, page, errors };
}

// 'load' + fonts.ready instead of 'networkidle': a slow third-party font request must not decide whether the page is ready.
// The first request of a fresh browser context occasionally stalls on a cold dev server, so retry the navigation (never the assertions).
const connect = async (page: Page) => {
  for (let attempt = 1; ; attempt++) {
    try {
      await page.goto(`${BASE}/connect`, { waitUntil: 'domcontentloaded', timeout: 12000 });
      await page.waitForSelector('.gc-hero', { timeout: 12000 });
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
const count = (page: Page) => page.textContent('[data-testid=connect-count]');
const cardIds = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-testid^=connect-card-]')].map((e) => e.dataset.testid!.replace('connect-card-', '')));
const scrollThrough = (page: Page) =>
  page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 80));
    }
    scrollTo(0, 0);
  });
const activeTestId = async (page: Page) => {
  await page.waitForTimeout(80); // focus is handed back on the next animation frame after the dialog unmounts
  return page.evaluate(() => document.activeElement?.getAttribute('data-testid'));
};

describe('layout across desktop viewports and locales', () => {
  for (const [w, h] of [[1280, 720], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440]] as const) {
    for (const locale of ['vi', 'en'] as const) {
      test(`${w}x${h} ${locale}: no overflow, directory starts in the first screen, 7 cards as 3-3-1, hero text is clear`, async () => {
        const { ctx, page, errors } = await open({ width: w, height: h });
        await connect(page);
        if (locale === 'en') await setLang(page, 'EN');
        // Plain data crosses the evaluate boundary; the geometry maths runs in Node (no helper functions in the page).
        const raw = await page.evaluate(() => ({
          ovf: document.documentElement.scrollWidth - innerWidth,
          intro: JSON.parse(JSON.stringify((document.createRange(), document.querySelector('.gc-hero__subtitle')!.getBoundingClientRect()))),
          title: JSON.parse(JSON.stringify(document.querySelector('.gc-hero__title')!.getBoundingClientRect())),
          crumbs: JSON.parse(JSON.stringify(document.querySelector('.gc-hero__crumbs')!.getBoundingClientRect())),
          hero: JSON.parse(JSON.stringify(document.querySelector('.gc-hero')!.getBoundingClientRect())),
          decor: [...document.querySelectorAll('.gc-hero__decor img')].map((i) => JSON.parse(JSON.stringify(i.getBoundingClientRect()))),
          dirHead: Math.round(document.querySelector('.gc-directory__head')!.getBoundingClientRect().top),
          groups: [...document.querySelectorAll('.gc-group')].map((g) => g.querySelectorAll('.gc-card').length),
          heroLinks: [...document.querySelectorAll('.gc-hero a, .gc-hero button')].filter((e) => !e.closest('.gc-hero__crumbs')).length,
        }));
        type Box = { left: number; right: number; top: number; bottom: number };
        const hit = (a: Box, b: Box) => !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
        const m = {
          ovf: raw.ovf,
          dirHead: raw.dirHead,
          groups: raw.groups,
          heroH: Math.round(raw.hero.height),
          textHitsDecor: raw.decor.some((d: Box) => hit(raw.intro, d) || hit(raw.title, d)),
          textHitsCrumbs: hit(raw.intro, raw.crumbs) || hit(raw.title, raw.crumbs),
          introInsideHero: raw.intro.bottom <= raw.hero.bottom && raw.intro.top >= raw.hero.top,
          heroLinks: raw.heroLinks,
        };
        assert.equal(m.ovf, 0);
        assert.ok(m.dirHead < h - 120, `directory heading at ${m.dirHead} for viewport height ${h}`);
        assert.deepEqual(m.groups, [3, 3, 1]);
        assert.ok(m.heroH >= 330 && m.heroH <= 415, `hero height ${m.heroH}`);
        assert.equal(m.textHitsDecor, false);
        assert.equal(m.textHitsCrumbs, false);
        assert.equal(m.introInsideHero, true);
        assert.equal(m.heroLinks, 0, 'no CTA in the hero');
        assert.deepEqual(errors, []);
        await ctx.close();
      });
    }
  }

  test('overlay header on /connect (and the other scene pages), solid on a plain page (404)', async () => {
    const { ctx, page } = await open();
    await connect(page);
    assert.equal(await page.evaluate(() => document.querySelector('.site-header')!.classList.contains('site-header--solid')), false);
    await page.goto(`${BASE}/khong-ton-tai`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.site-header');
    assert.equal(await page.evaluate(() => document.querySelector('.site-header')!.classList.contains('site-header--solid')), true);
    await ctx.close();
  });

  test('card photos keep their proportions: cover/contain only, declared size equals the file, never stretched', async () => {
    const { ctx, page } = await open();
    await connect(page);
    await scrollThrough(page);
    await page.waitForTimeout(300);
    const imgs = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLImageElement>('.gc-photo img')].map((i) => ({
        fit: getComputedStyle(i).objectFit,
        ok: i.complete && i.naturalWidth > 0,
        declared: `${i.getAttribute('width')}x${i.getAttribute('height')}`,
        natural: `${i.naturalWidth}x${i.naturalHeight}`,
      })),
    );
    assert.equal(imgs.length, 10);
    for (const i of imgs) {
      assert.ok(i.fit === 'cover' || i.fit === 'contain', `object-fit ${i.fit}`);
      assert.equal(i.ok, true);
      assert.equal(i.declared, i.natural);
    }
    await ctx.close();
  });
});

describe('search and filters', () => {
  test('accent-insensitive search, filters with counts, empty state, reset', async () => {
    const { ctx, page } = await open();
    await connect(page);
    assert.equal(await count(page), '7/7 cộng đồng · 3 nhóm');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.gc-filter')].map((b) => b.textContent)), ['Tất cả · 7', 'CLB sinh viên · 3', 'Tổ chức · 3', 'Mạng lưới · 1']);

    await page.fill('[data-testid=connect-search]', 'sinh vien');
    assert.deepEqual(await cardIds(page), ['guc', 'usth-eco', 'neu-ngc']);
    await page.fill('[data-testid=connect-search]', 'ĐẠI HỌC NGOẠI NGỮ');
    assert.deepEqual(await cardIds(page), ['guc']);
    await page.fill('[data-testid=connect-search]', 'khi hau');
    assert.deepEqual(await cardIds(page), ['ynet']);
    assert.equal(await count(page), '1/7 cộng đồng · 1 nhóm');

    await page.fill('[data-testid=connect-search]', 'khong co ket qua nay');
    assert.equal(await page.isVisible('[data-testid=connect-empty]'), true);
    assert.equal(await count(page), '0/7 cộng đồng · 0 nhóm');
    await page.click('[data-testid=connect-empty] button');
    assert.equal((await cardIds(page)).length, 7);
    assert.equal(await page.inputValue('[data-testid=connect-search]'), '');

    await page.click('[data-testid=connect-filter-organization]');
    assert.deepEqual(await cardIds(page), ['kvc', 'greenhub', 'live-learn']);
    assert.equal(await page.getAttribute('[data-testid=connect-filter-organization]', 'aria-pressed'), 'true');
    await page.click('[data-testid=connect-filter-network]');
    assert.deepEqual(await cardIds(page), ['ynet']);
    await ctx.close();
  });

  test('switching language keeps the filter and the search text', async () => {
    const { ctx, page } = await open();
    await connect(page);
    await page.click('[data-testid=connect-filter-club]');
    await page.fill('[data-testid=connect-search]', 'tai che');
    await setLang(page, 'EN');
    assert.deepEqual(await cardIds(page), ['guc']);
    assert.equal(await page.inputValue('[data-testid=connect-search]'), 'tai che');
    assert.equal(await page.getAttribute('[data-testid=connect-filter-club]', 'aria-pressed'), 'true');
    assert.equal(await count(page), '1/7 communities · 1 group');
    assert.match((await page.textContent('[data-testid=connect-card-guc]'))!, /Recycling/);
    await setLang(page, 'VI');
    assert.match((await page.textContent('[data-testid=connect-card-guc]'))!, /Tái chế/);
    await ctx.close();
  });
});

describe('detail dialog', () => {
  test('Enter opens, Tab stays inside, Esc closes, focus returns, scroll lock released', async () => {
    const { ctx, page, errors } = await open();
    await connect(page);
    await page.focus('[data-testid=connect-card-neu-ngc]');
    await page.keyboard.press('Enter');
    await page.waitForSelector('[data-testid=connect-modal][open]');
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains('gc-scroll-lock')), true);
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).overflow), 'hidden');
    assert.equal(await page.getAttribute('[data-testid=connect-modal]', 'aria-labelledby'), 'gc-modal-title');
    assert.match((await page.textContent('#gc-modal-title'))!, /NEU Green Generation Club/);
    // Public-facing copy: no internal source-note wording.
    assert.doesNotMatch((await page.textContent('[data-testid=connect-modal]'))!, /chưa (được )?xác nhận|Website ghi nhận|liệt kê|Báo .* ghi nhận/);
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => !!document.activeElement?.closest('dialog')), true, `Tab ${i} left the dialog`);
    }
    await page.keyboard.press('Escape');
    await page.waitForSelector('[data-testid=connect-modal]', { state: 'detached' });
    assert.equal(await activeTestId(page), 'connect-card-neu-ngc');
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains('gc-scroll-lock')), false);
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  test('close button and backdrop click close it; focus returns to the card', async () => {
    const { ctx, page } = await open();
    await connect(page);
    await page.click('[data-testid=connect-card-kvc]');
    await page.click('[data-testid=connect-modal-close]');
    await page.waitForSelector('[data-testid=connect-modal]', { state: 'detached' });
    assert.equal(await activeTestId(page), 'connect-card-kvc');
    await page.click('[data-testid=connect-card-ynet]');
    await page.mouse.click(8, 8); // backdrop
    await page.waitForSelector('[data-testid=connect-modal]', { state: 'detached' });
    assert.equal(await activeTestId(page), 'connect-card-ynet');
    await ctx.close();
  });

  test('every community dialog lists official + sources; external links are safe and none is a sign-up link', async () => {
    const { ctx, page } = await open();
    await connect(page);
    for (const id of await cardIds(page)) {
      await page.click(`[data-testid=connect-card-${id}]`);
      const links = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLAnchorElement>('dialog a')].map((a) => ({ href: a.href, target: a.target, rel: a.rel, text: a.textContent!.trim() })),
      );
      assert.ok(links.length >= 3, `${id}: official link + at least two sources`);
      for (const l of links) {
        assert.match(l.href, /^https:\/\//);
        assert.equal(l.target, '_blank');
        assert.ok(l.rel.includes('noopener') && l.rel.includes('noreferrer'));
        assert.equal(/đăng ký|sign.?up|register|join/i.test(l.text), false);
      }
      await page.keyboard.press('Escape');
      await page.waitForSelector('[data-testid=connect-modal]', { state: 'detached' });
    }
    await ctx.close();
  });
});

describe('stories and wording', () => {
  test('stories: one large + two small, locale dates, honest source links, no invented numbers', async () => {
    const { ctx, page } = await open();
    await connect(page);
    assert.equal(await page.locator('.gc-story--featured').count(), 1);
    assert.equal(await page.locator('.gc-story').count(), 3);
    assert.match((await page.textContent('[data-testid=connect-story-phuc-tan-cleanup] time'))!, /24\/07\/2026/);
    assert.equal(await page.getAttribute('[data-testid=connect-story-phuc-tan-cleanup] a', 'href'), 'https://keepvietnamclean.org/');
    await setLang(page, 'EN');
    assert.match((await page.textContent('[data-testid=connect-story-phuc-tan-cleanup] time'))!, /July 24, 2026/);
    const text = (await page.textContent('#stories'))!;
    assert.equal(/\d+\s*(likes|lượt thích|members|thành viên)/i.test(text), false);
    assert.equal(/upcoming|sắp diễn ra|đăng ký/i.test(text), false);
    await ctx.close();
  });

  test('no form, contact link or storage written by this page', async () => {
    const { ctx, page } = await open();
    await connect(page);
    const m = await page.evaluate(() => ({
      forms: document.querySelectorAll('form, textarea, select').length,
      inputs: document.querySelectorAll('main input').length,
      contact: document.querySelectorAll('main a[href^="mailto:"], main a[href^="tel:"]').length,
      keys: Object.keys(localStorage),
    }));
    assert.equal(m.forms, 0);
    assert.equal(m.inputs, 1);
    assert.equal(m.contact, 0);
    assert.ok(m.keys.every((k) => k === 'brainroot.locale.v1'), `unexpected storage: ${m.keys}`);
    await ctx.close();
  });
});

describe('photo rights and fallback', () => {
  test('when no photo can be loaded, every card, story and dialog falls back to a labelled illustration', async () => {
    const { ctx, page } = await open();
    await ctx.route('**/__connect-review/**', (route) => route.abort());
    await ctx.route('**/assets/green-connect/photos/**', (route) => route.abort());
    await connect(page);
    await scrollThrough(page);
    await page.waitForTimeout(300);
    const states = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-photo-state]')].map((e) => e.dataset.photoState));
    assert.equal(states.length, 10);
    assert.ok(states.every((s) => s === 'fallback'), states.join());
    assert.equal(await page.locator('.gc-photo__tag').first().textContent(), 'Minh họa');
    assert.equal(await page.locator('main img[src*="__connect-review"]').count(), 0);
    await page.click('[data-testid=connect-card-guc]');
    assert.equal(await page.locator('dialog .gc-photo--fallback').count(), 1);
    await ctx.close();
  });

  test('7 community photos load from local assets; story photos come only from the dev route', async () => {
    const { ctx, page } = await open();
    await connect(page);
    const srcs = await page.evaluate(() => [...document.querySelectorAll<HTMLImageElement>('.gc-photo img')].map((i) => i.getAttribute('src')!));
    assert.equal(srcs.filter((s) => s.includes('/assets/green-connect/photos/')).length, 7);
    assert.ok(srcs.every((s) => s.includes('/assets/green-connect/photos/') || s.includes('/__connect-review/')));
    await ctx.close();
  });
});

describe('motion and accessibility', () => {
  test('reduced motion removes card transitions', async () => {
    const { ctx, page } = await open({ reducedMotion: 'reduce' });
    await connect(page);
    const m = await page.evaluate(() => ({
      card: getComputedStyle(document.querySelector('.gc-card')!).transitionDuration,
    }));
    assert.equal(m.card, '0s');
    await ctx.close();
  });

  test('keyboard order: search, filters, then cards in reading order, with a visible focus ring', async () => {
    const { ctx, page } = await open();
    await connect(page);
    await page.focus('[data-testid=connect-search]');
    const order: string[] = [];
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      order.push((await activeTestId(page)) ?? '');
    }
    assert.deepEqual(order.slice(0, 4), ['connect-filter-all', 'connect-filter-club', 'connect-filter-organization', 'connect-filter-network']);
    assert.deepEqual(order.slice(4, 8), ['connect-card-guc', 'connect-card-usth-eco', 'connect-card-neu-ngc', 'connect-card-kvc']);
    assert.notEqual(await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle), 'none');
    await ctx.close();
  });

  for (const lang of ['VI', 'EN'] as const) {
    test(`axe (${lang}): page and open dialog have no violations`, async () => {
      const { ctx, page } = await open();
      await connect(page);
      if (lang === 'EN') await setLang(page, 'EN');
      const pageResult = await new AxeBuilder({ page }).withTags(AXE_TAGS).exclude('.gc-hero').analyze();
      assert.deepEqual(pageResult.violations.map((v) => `${v.id}:${v.nodes[0]?.target.join(' ')}`), []);
      await page.click('[data-testid=connect-card-live-learn]');
      const dialogResult = await new AxeBuilder({ page }).include('dialog').withTags(AXE_TAGS).analyze();
      assert.deepEqual(dialogResult.violations.map((v) => `${v.id}:${v.nodes[0]?.target.join(' ')}`), []);
      await ctx.close();
    });
  }
});
