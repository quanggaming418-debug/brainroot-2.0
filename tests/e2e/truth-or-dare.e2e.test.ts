/**
 * Truth or Dare play screen (Final: Green Game Table × original card art). Run with `npm run test:e2e` (own Vite dev server, port 5193).
 *  - 320 combinations (20 cards × 2 sides × VI/EN × 4 viewports) measured on the real front-face component via a test-only harness.
 *  - A real 20-card session per viewport/locale: card ratio 7:12, only the chosen side's text exists, no ID/theme/timer on the card,
 *    prompt fits its slot or the dedicated reader shows it, controls stay on one desktop screen.
 *  - Pixel contrast of the printed slots, axe on the main states.
 */
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { AxeBuilder } from '@axe-core/playwright';
import { chromium, type Browser, type Page } from 'playwright';
import { createServer, type ViteDevServer } from 'vite';

const PORT = 5193;
const BASE = `http://localhost:${PORT}/brainroot-2.0`;
let server: ViteDevServer;
let browser: Browser;

before(async () => {
  server = await createServer({ server: { port: PORT, strictPort: true }, logLevel: 'silent' });
  await server.listen();
  browser = await chromium.launch();
  const warm = await browser.newPage();
  await warm.goto(`${BASE}/games/fact-act/play`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await warm.waitForTimeout(2500);
  await warm.close();
});

after(async () => {
  await browser?.close();
  await server?.close();
});

async function openPlay(width: number, height: number, lang: 'VI' | 'EN') {
  const ctx = await browser.newContext({ viewport: { width, height } });
  await ctx.addInitScript('window.__name = function (f) { return f; };');
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto(`${BASE}/games/fact-act/play`, { waitUntil: 'domcontentloaded', timeout: 20000 });
  await page.waitForSelector('[data-testid=tod-btn-play]');
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  if (lang === 'EN') await page.click('.main-nav__lang-desktop .lang-switch__btn:has-text("EN")');
  return { ctx, page, errors };
}

const startSession = async (page: Page) => {
  await page.click('[data-testid=tod-btn-play]');
  await page.waitForSelector('[data-testid=tod-scene-choose]', { timeout: 8000 });
};

const VIEWPORTS = [
  [1280, 720],
  [1440, 900],
  [1920, 1080],
  [2560, 1440],
] as const;

describe('Truth or Dare play screen', () => {
  for (const [w, h] of VIEWPORTS) {
    for (const lang of ['VI', 'EN'] as const) {
      test(`40 card×side combinations at ${w}x${h} ${lang}: ratio 7:12, prompt fits at >=14px or the reader takes over`, async () => {
        const { ctx, page, errors } = await openPlay(w, h, lang);
        const rows = await page.evaluate(async (loc) => {
          // Browser-side URL (served by Vite); the cast only restores the module's types for the type-checker.
          const harnessUrl = '/brainroot-2.0/tests/e2e/harness/todFrontHarness.tsx';
          const m = (await import(harnessUrl)) as typeof import('./harness/todFrontHarness.tsx');
          const res = [];
          for (const id of m.cardIds) for (const side of ['truth', 'dare'] as const) res.push(await m.measure(id, side, loc));
          return res;
        }, lang.toLowerCase() as 'vi' | 'en');
        assert.equal(rows.length, 40);
        for (const r of rows) {
          assert.ok(Math.abs(r.ratio - 12 / 7) < 0.01, `${r.pairId} ${r.side}: card ratio ${r.ratio}`);
          if (!r.fallback) {
            assert.ok(r.overflow <= 1, `${r.pairId} ${r.side}: prompt overflows its slot by ${r.overflow}px`);
            assert.ok(r.fontPx >= 14, `${r.pairId} ${r.side}: font ${r.fontPx}px`);
          }
        }
        const fallbacks = rows.filter((r) => r.fallback);
        assert.ok(fallbacks.length <= 2, `reader fallback used ${fallbacks.length}x: ${fallbacks.map((f) => f.pairId + ':' + f.side).join(', ')}`);
        assert.deepEqual(errors, []);
        await ctx.close();
      });
    }
  }

  for (const [w, h] of [
    [1280, 720],
    [1440, 900],
    [1920, 1080],
  ] as const) {
    for (const lang of ['VI', 'EN'] as const) {
      test(`real 20-card session at ${w}x${h} ${lang}: one chosen side only, nothing on the card but art + prompt, controls on screen`, async () => {
        const { ctx, page, errors } = await openPlay(w, h, lang);
        await startSession(page);
        const seen = new Set<string>();
        for (let turn = 0; turn < 20; turn++) {
          await page.waitForSelector('[data-testid=tod-scene-choose]', { timeout: 8000 });
          const truthLocked = await page.locator('[data-testid=tod-choose-truth]').isDisabled();
          const side = truthLocked || turn % 2 === 0 ? 'dare' : 'truth';
          await page.click(`[data-testid=tod-choose-${side}]`);
          await page.click('[data-testid=tod-btn-draw]');
          await page.waitForSelector('[data-testid^=tod-revealed]', { timeout: 6000 });
          await page.waitForTimeout(850);
          const m = await page.evaluate(() => {
            const r = (e: Element) => e.getBoundingClientRect();
            const face = document.querySelector('.tod-card-face--front') as HTMLElement;
            const prompt = document.querySelector('[data-testid=tod-front-prompt]') as HTMLElement;
            const reader = document.querySelector('[data-testid=tod-reader]') as HTMLElement | null;
            const panel = document.querySelector('[data-testid=tod-action-panel]') as HTMLElement;
            const frame = face.getBoundingClientRect();
            return {
              text: reader ? reader.querySelector('.tod-reader__text')!.textContent ?? '' : prompt.textContent ?? '',
              promptHidden: prompt.hidden,
              readerShown: !!reader,
              overflow: (prompt.firstElementChild as HTMLElement).scrollHeight - prompt.clientHeight,
              fontPx: parseFloat(getComputedStyle(prompt).fontSize),
              promptNodes: face.querySelectorAll('[data-testid=tod-front-prompt]').length,
              faceText: face.innerText.replace(/\s+/g, ' ').trim(), // rendered text only: a hidden prompt (reader fallback) is display:none
              ratio: frame.height / frame.width,
              cardTop: frame.top,
              cardBottom: frame.bottom,
              panelBottom: r(panel).bottom,
              hScroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
              vh: innerHeight,
            };
          });
          seen.add(m.text);
          assert.equal(m.promptNodes, 1, `turn ${turn}: exactly one prompt node on the card`);
          assert.equal(m.faceText, m.promptHidden ? '' : m.text.replace(/\s+/g, ' ').trim(), `turn ${turn}: card face holds only the chosen prompt text`);
          assert.ok(Math.abs(m.ratio - 12 / 7) < 0.02, `turn ${turn}: ratio ${m.ratio}`);
          if (m.promptHidden) assert.ok(m.readerShown, `turn ${turn}: reader fallback replaces the hidden prompt`);
          else {
            assert.ok(m.overflow <= 1, `turn ${turn}: prompt overflows by ${m.overflow}px`);
            assert.ok(m.fontPx >= 14, `turn ${turn}: font ${m.fontPx}px`);
          }
          assert.ok(m.hScroll <= 0, `turn ${turn}: horizontal scroll ${m.hScroll}px`);
          if (turn === 0) {
            assert.ok(m.cardBottom <= m.vh + 2, `card bottom ${m.cardBottom}px vs viewport ${m.vh}px`);
            assert.ok(m.panelBottom <= m.vh + 2, `action panel bottom ${m.panelBottom}px vs viewport ${m.vh}px`);
          }
          await page.click('[data-testid=tod-btn-done]');
        }
        assert.ok(seen.size >= 18, `${seen.size} distinct prompts were checked`);
        await page.waitForSelector('[data-testid=tod-scene-done]', { timeout: 8000 }).catch(() => undefined);
        assert.deepEqual(errors, []);
        await ctx.close();
      });
    }
  }

  test('pixel contrast: dark prompt ink on every printed text slot is >= 4.5:1 (worst pixel, 40 slots)', async () => {
    const { ctx, page } = await openPlay(1440, 900, 'VI');
    const worst = await page.evaluate(async () => {
      const artUrl = '/brainroot-2.0/src/features/truthOrDare/truthOrDareCardArt.ts';
      const slots = ((await import(artUrl)) as typeof import('../../src/features/truthOrDare/truthOrDareCardArt.ts')).CARD_ART_SLOTS;
      const lum = (r: number, g: number, b: number) => {
        const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const ink = lum(0x23, 0x35, 0x2c);
      let min = Infinity;
      for (const id of Object.keys(slots)) {
        const img = new Image();
        img.src = `/brainroot-2.0/assets/truth-or-dare/v1/experience/cards/front/${id}.webp`;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const x = c.getContext('2d')!;
        x.drawImage(img, 0, 0);
        for (const side of ['truth', 'dare'] as const) {
          const [t0, t1] = slots[id][side];
          const top = side === 'dare' && id === 'TD-18' ? Math.max(67, t0) : t0;
          const x0 = Math.round(c.width * (side === 'truth' ? 0.15 : 0.05));
          const d = x.getImageData(x0, Math.round((c.height * top) / 100), Math.round(c.width * 0.95) - x0, Math.round((c.height * (t1 - top)) / 100)).data;
          for (let i = 0; i < d.length; i += 4) {
            const L = lum(d[i], d[i + 1], d[i + 2]);
            min = Math.min(min, (Math.max(L, ink) + 0.05) / (Math.min(L, ink) + 0.05));
          }
        }
      }
      return min;
    });
    assert.ok(worst >= 4.5, `worst pixel contrast ${worst.toFixed(2)}:1`);
    await ctx.close();
  });

  test('choose screen: Truth and Dare cards are equal, labels line up, mascots never sit on the labels', async () => {
    for (const [w, h] of [
      [1280, 720],
      [1440, 900],
    ] as const) {
      const { ctx, page } = await openPlay(w, h, 'VI');
      await startSession(page);
      const m = await page.evaluate(() => {
        const r = (sel: string) => document.querySelector(sel)!.getBoundingClientRect();
        return {
          truth: r('[data-testid=tod-choose-truth]'),
          dare: r('[data-testid=tod-choose-dare]'),
          tl: r('[data-testid=tod-choose-truth] .tod-choice-card__label'),
          dl: r('[data-testid=tod-choose-dare] .tod-choice-card__label'),
          ti: r('[data-testid=tod-choose-truth] .tod-choice-card__art img'),
          tm: r('[data-testid=tod-choose-truth] .tod-choice-card__meta'),
          di: r('[data-testid=tod-choose-dare] .tod-choice-card__art img'),
          dm: r('[data-testid=tod-choose-dare] .tod-choice-card__meta'),
        };
      });
      assert.ok(Math.abs(m.truth.width - m.dare.width) < 1 && Math.abs(m.truth.height - m.dare.height) < 1);
      assert.ok(Math.abs(m.tl.top - m.dl.top) < 1, `labels differ by ${Math.abs(m.tl.top - m.dl.top)}px`);
      assert.ok(m.ti.bottom <= m.tm.top + 1 && m.di.bottom <= m.dm.top + 1, `${w}x${h}: mascot overlaps the label`);
      await ctx.close();
    }
  });

  test('arrival: one h1, Play is on screen, card back art is the original image', async () => {
    const { ctx, page } = await openPlay(1280, 720, 'VI');
    const m = await page.evaluate(() => ({
      h1: document.querySelectorAll('h1').length,
      play: document.querySelector('[data-testid=tod-btn-play]')!.getBoundingClientRect(),
      vh: innerHeight,
      arts: [...document.querySelectorAll('.tod-mini-card__art')].map((i) => (i as HTMLImageElement).src),
    }));
    assert.equal(m.h1, 1);
    assert.ok(m.play.bottom <= m.vh && m.play.top >= 0);
    assert.ok(m.arts.length >= 3 && m.arts.every((s) => s.endsWith('card_back_original.webp')));
    await ctx.close();
  });

  test('truth lock: Truth is disabled with an explanation right after a Truth turn', async () => {
    const { ctx, page } = await openPlay(1440, 900, 'VI');
    await startSession(page);
    await page.click('[data-testid=tod-choose-truth]');
    await page.click('[data-testid=tod-btn-draw]');
    await page.waitForSelector('[data-testid=tod-revealed-truth]');
    await page.click('[data-testid=tod-btn-done]');
    await page.waitForSelector('[data-testid=tod-scene-choose]');
    assert.equal(await page.locator('[data-testid=tod-choose-truth]').isDisabled(), true);
    assert.ok(await page.locator('[data-testid=tod-truth-locked-note]').isVisible());
    await ctx.close();
  });

  test('skip label states its consequence and opens the Green Penalty wheel', async () => {
    const { ctx, page } = await openPlay(1440, 900, 'VI');
    await startSession(page);
    await page.click('[data-testid=tod-choose-dare]');
    await page.click('[data-testid=tod-btn-draw]');
    await page.waitForSelector('[data-testid=tod-revealed-dare]');
    assert.match((await page.locator('[data-testid=tod-btn-skip]').textContent()) ?? '', /Green Penalty/);
    assert.ok(await page.getByText('Bỏ qua sẽ mở vòng quay Green Penalty.').isVisible());
    await page.click('[data-testid=tod-btn-skip]');
    await page.waitForSelector('[role=dialog]');
    await ctx.close();
  });

  for (const lang of ['VI', 'EN'] as const) {
    test(`axe on the play screen (arrival, choose, revealed card), ${lang}`, async () => {
      const { ctx, page } = await openPlay(1440, 900, lang);
      const run = async (label: string) => {
        const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice']).analyze();
        assert.deepEqual(res.violations.map((v) => `${label} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`), []);
      };
      await run('arrival');
      await startSession(page);
      await run('choose');
      await page.click('[data-testid=tod-choose-dare]');
      await page.click('[data-testid=tod-btn-draw]');
      await page.waitForSelector('[data-testid^=tod-revealed]');
      await page.waitForTimeout(850);
      await run('card');
      await ctx.close();
    });
  }
});
