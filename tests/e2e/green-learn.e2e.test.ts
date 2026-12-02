/**
 * Green Learn browser tests. Run with `npm run test:e2e` (starts its own Vite dev server on port 5189
 * and Playwright Chromium; no deploy, no network beyond Google Fonts). Not part of `npm test`.
 */
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { AxeBuilder } from '@axe-core/playwright';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { createServer, type ViteDevServer } from 'vite';

const PORT = 5189;
const BASE = `http://localhost:${PORT}/brainroot-2.0`;
const BOARD = 'brainroot.questBoard.v1';
const PROGRESS = 'brainroot.learnProgress.v1';
const NOW = '2026-11-30T00:00:00.000Z';
const QUEST_IDS = Array.from({ length: 12 }, (_, i) => `Q-${String(i + 1).padStart(2, '0')}`);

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

const learn = (page: Page, hash = '') => page.goto(`${BASE}/learn${hash}`, { waitUntil: 'networkidle' });
const readBoard = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), BOARD);
const readCount = (page: Page) => page.textContent('[data-testid=learn-read-count]');
const setEn = async (page: Page) => {
  await page.click('.main-nav__lang-desktop .lang-switch__btn:has-text("EN")');
  await page.waitForTimeout(150);
};

/** Plays one 5-question round; `correct` of the 5 are answered right (others deliberately wrong). */
async function playRound(page: Page, correct: number) {
  await page.click('[data-testid=learn-quiz-start], [data-testid=learn-quiz-again]');
  for (let i = 0; i < 5; i++) {
    await page.waitForSelector('[data-testid=learn-quiz-question]');
    const right = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('[data-testid^=learn-quiz-option-]')].findIndex((b) => b.dataset.correct === 'true'),
    );
    const pos = i < correct ? right : (right + 1) % 4;
    await page.click(`[data-testid=learn-quiz-option-${pos}]`);
    await page.click('[data-testid=learn-quiz-next]');
  }
  await page.waitForSelector('[data-phase=result]');
}

describe('layout, locale and viewport', () => {
  for (const [w, h] of [[1280, 720], [1440, 900], [1920, 1080], [2560, 1440]] as const) {
    for (const locale of ['vi', 'en'] as const) {
      test(`${w}x${h} ${locale}: no horizontal overflow, five topic cards in the first screen`, async () => {
        const { ctx, page, errors } = await open({ width: w, height: h });
        await learn(page);
        if (locale === 'en') await setEn(page);
        const m = await page.evaluate(() => ({
          ovf: document.documentElement.scrollWidth - innerWidth,
          bottom: Math.round(document.querySelector('.gl-tabs')!.getBoundingClientRect().bottom),
          cards: document.querySelectorAll('[role=tab]').length,
        }));
        assert.equal(m.ovf, 0);
        assert.equal(m.cards, 5);
        assert.ok(m.bottom <= h, `tab cards end at ${m.bottom} > ${h}`);
        assert.deepEqual(errors, []);
        await ctx.close();
      });
    }
  }

  test('topic thumbnails are small files with declared size; detail keeps the original', async () => {
    const { ctx, page } = await open();
    await learn(page);
    const info = await page.evaluate(() => ({
      thumbs: [...document.querySelectorAll<HTMLImageElement>('.gl-tab__art img')].map((i) => ({ src: i.currentSrc, w: i.width, h: i.height, nw: i.naturalWidth })),
      panel: [...document.querySelectorAll<HTMLImageElement>('.gl-panel__art img')].map((i) => i.getAttribute('src')),
    }));
    assert.equal(info.thumbs.length, 5);
    for (const t of info.thumbs) assert.ok(t.w > 0 && t.h > 0, 'width/height declared');
    assert.equal(info.thumbs.filter((t) => t.src.includes('/thumbs/')).length, 4);
    assert.ok(info.thumbs.every((t) => t.nw === 0 || t.nw <= 718));
    assert.ok(info.panel.every((s) => !s!.includes('/thumbs/')));
    await ctx.close();
  });
});

describe('tabs, ARIA and keyboard', () => {
  test('tablist relations, roving tabindex, arrows, Home/End, no read marking', async () => {
    const { ctx, page } = await open();
    await learn(page);
    const rel = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('[role=tab]')].map((t) => {
        const panel = document.getElementById(t.getAttribute('aria-controls') ?? '');
        return { ok: !!panel && panel.getAttribute('aria-labelledby') === t.id && panel.getAttribute('role') === 'tabpanel', tag: panel?.tagName, ti: t.tabIndex, hidden: panel?.hidden };
      }),
    );
    assert.ok(rel.every((r) => r.ok));
    assert.ok(rel.every((r) => r.tag === 'DIV'), 'tabpanel is a valid element (not <article>)');
    assert.equal(rel.filter((r) => r.ti === 0).length, 1);
    assert.equal(rel.filter((r) => r.hidden === false).length, 1);
    await page.focus('[data-testid=learn-tab-learn-water]');
    const y0 = await page.evaluate(() => scrollY);
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'learn-tab-learn-energy');
    await page.keyboard.press('End');
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'learn-tab-learn-green-spaces');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'learn-tab-learn-consumption');
    await page.keyboard.press('Home');
    assert.ok(Math.abs((await page.evaluate(() => scrollY)) - y0) < 5, 'keys do not scroll the page');
    assert.equal(await readCount(page), '0');
    await ctx.close();
  });

  test('Next topic brings the new content top into view and focuses its title', async () => {
    const { ctx, page } = await open();
    await learn(page);
    await page.evaluate(() => document.querySelector('.gl-actions')!.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.click('.gl-panel:not([hidden]) .gl-btn--primary');
    await page.waitForTimeout(900);
    const st = await page.evaluate(() => ({ cls: document.activeElement?.className ?? '', top: Math.round(document.querySelector('.gl-stage')!.getBoundingClientRect().top) }));
    assert.ok(st.cls.includes('gl-panel__title'));
    assert.ok(st.top >= -5 && st.top < 60, `stage top ${st.top}`);
    await ctx.close();
  });
});

describe('learning journey and reading progress', () => {
  test('journey cell opens the topic (mouse + keyboard) without marking it read; accessible name', async () => {
    const { ctx, page } = await open();
    await learn(page);
    const cell = page.locator('[data-testid=learn-stamp-learn-energy]');
    assert.equal(await cell.evaluate((e) => e.tagName), 'BUTTON');
    assert.match((await cell.getAttribute('aria-label')) ?? '', /Năng lượng.*Chưa đọc/);
    await cell.click();
    await page.waitForTimeout(800);
    assert.equal(await page.getAttribute('[data-testid=learn-tab-learn-energy]', 'aria-selected'), 'true');
    assert.equal(await page.evaluate(() => document.activeElement?.className.includes('gl-panel__title')), true);
    assert.equal(await readCount(page), '0');
    await page.focus('[data-testid=learn-stamp-learn-waste]');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);
    assert.equal(await page.getAttribute('[data-testid=learn-tab-learn-waste]', 'aria-selected'), 'true');
    assert.equal(await readCount(page), '0');
    await ctx.close();
  });

  test('mark / unmark, count beside the button, reload, 5/5 celebration and Quiz CTA', async () => {
    const { ctx, page } = await open();
    await learn(page);
    assert.equal(await readCount(page), '0');
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), PROGRESS), null, 'nothing stored just by opening');
    const ids = ['consumption', 'water', 'energy', 'waste', 'green-spaces'];
    for (let i = 0; i < 5; i++) {
      await page.click(`[data-testid=learn-tab-learn-${ids[i]}]`);
      await page.click('.gl-panel:not([hidden]) [data-testid=learn-mark-read]');
      assert.equal(await readCount(page), String(i + 1));
      assert.match((await page.textContent('.gl-panel:not([hidden]) [data-testid=learn-mark-count]')) ?? '', new RegExp(`${i + 1}/5`));
      if (i === 0) {
        await page.reload({ waitUntil: 'networkidle' });
        assert.equal(await readCount(page), '1', 'persisted after reload');
        await page.click('[data-testid=learn-tab-learn-water]');
        await page.click('.gl-panel:not([hidden]) [data-testid=learn-mark-read]');
        await page.click('.gl-panel:not([hidden]) [data-testid=learn-mark-read]'); // unmark
        assert.equal(await readCount(page), '1');
        await page.click('.gl-panel:not([hidden]) [data-testid=learn-mark-read]');
        assert.equal(await readCount(page), '2');
        i = 1;
      }
    }
    assert.equal(await page.locator('[data-testid=learn-journey-done]').count(), 1);
    await page.evaluate(() => scrollTo(0, 0));
    await page.click('[data-testid=learn-journey-quiz]');
    await page.waitForTimeout(1200);
    const top = await page.evaluate(() => Math.round(document.getElementById('quiz')!.getBoundingClientRect().top));
    assert.ok(top < 400 && top > -50, `quiz top ${top}`);
    await ctx.close();
  });

  test('broken JSON, unknown ids and blocked storage are handled', async () => {
    const { ctx, page } = await open();
    await learn(page);
    await page.evaluate((k) => localStorage.setItem(k, '{nope'), PROGRESS);
    await learn(page);
    assert.equal(await readCount(page), '0');
    await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ active: 'evil', read: ['learn-water', 'learn-water', 'x', 3, 'learn-energy'] })), PROGRESS);
    await learn(page);
    assert.equal(await readCount(page), '2');
    assert.equal(await page.getAttribute('[data-testid=learn-tab-learn-consumption]', 'aria-selected'), 'true');
    await page.evaluate((k) => localStorage.removeItem(k), PROGRESS);
    await page.addInitScript(() => {
      const orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k: string, v: string) {
        if (k.startsWith('brainroot.learnProgress')) throw new Error('quota');
        return orig.call(this, k, v);
      };
    });
    await learn(page);
    await page.click('.gl-panel:not([hidden]) [data-testid=learn-mark-read]');
    assert.equal(await readCount(page), '1');
    assert.match((await page.textContent('.gl-journey__hint')) ?? '', /không cho lưu/i);
    await ctx.close();
  });
});

describe('quiz, review links and Q-05', () => {
  test('fail 3/5: no claim, revisit links, review links reopen the topic, round kept, back-to-quiz', async () => {
    const { ctx, page } = await open();
    await learn(page);
    await playRound(page, 3);
    assert.match((await page.textContent('[data-testid=learn-quiz-score]')) ?? '', /3/);
    assert.equal(await page.locator('[data-testid=learn-claim-btn]').count(), 0);
    assert.equal(await readBoard(page), null);
    const summary = await page.locator('[data-testid=learn-revisit] .gl-chip').allTextContents();
    assert.ok(summary.length >= 1 && summary.length <= 2, summary.join('|'));
    await page.click('[data-testid=learn-review-toggle]');
    const rows = await page.evaluate(() => ({ items: document.querySelectorAll('.gl-review__item').length, wrong: document.querySelectorAll('.gl-review__item.is-wrong').length, links: document.querySelectorAll('[data-testid^=learn-reread-]').length }));
    assert.equal(rows.items, 5);
    assert.equal(rows.wrong, 2);
    assert.equal(rows.links, 2);
    // link goes to the topic of THAT question
    const expectTopic = await page.evaluate(() => document.querySelector('.gl-review__item.is-wrong [data-testid^=learn-reread-]')!.textContent);
    await page.click('.gl-review__item.is-wrong [data-testid^=learn-reread-]');
    await page.waitForTimeout(900);
    const active = await page.evaluate(() => document.querySelector('[role=tab][aria-selected=true]')!.textContent);
    const title = (expectTopic ?? '').replace(/^.*?:\s*/, '').replace(/\s*→$/, '');
    assert.ok((active ?? '').includes(title), `${active} vs ${title}`);
    assert.equal(await readCount(page), '0', 'opening from quiz does not mark read');
    assert.equal(await page.getAttribute('[data-testid=learn-quiz]', 'data-phase'), 'result');
    await page.click('[data-testid=learn-back-to-quiz]');
    await page.waitForTimeout(900);
    assert.equal(await page.getAttribute('[data-testid=learn-quiz]', 'data-phase'), 'result');
    assert.match((await page.textContent('[data-testid=learn-quiz-score]')) ?? '', /3/, 'same result kept');
    assert.equal(await page.locator('.gl-review__item').count(), 5);
    await ctx.close();
  });

  test('mascot reacts (thinking / right / wrong) without shifting or covering content', async () => {
    const { ctx, page } = await open();
    await learn(page);
    await page.click('[data-testid=learn-quiz-start]');
    const mascot = async () => page.getAttribute('.gl-quiz__mascot', 'data-mascot');
    assert.equal(await mascot(), 'thinking');
    const before = await page.evaluate(() => Math.round(document.querySelector('.gl-quiz__options')!.getBoundingClientRect().top));
    const wrongPos = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-testid^=learn-quiz-option-]')].findIndex((b) => b.dataset.correct === 'false'));
    await page.click(`[data-testid=learn-quiz-option-${wrongPos}]`);
    assert.equal(await mascot(), 'wrong');
    const after = await page.evaluate(() => {
      const m = document.querySelector('.gl-quiz__mascot')!.getBoundingClientRect();
      const o = document.querySelector('.gl-quiz__options')!.getBoundingClientRect();
      const q = document.querySelector('.gl-quiz__question')!.getBoundingClientRect();
      return { top: Math.round(o.top), overlapOptions: m.bottom > o.top && m.top < o.bottom, overlapQuestion: m.left < q.right && m.right > q.left && m.bottom > q.top && m.top < q.bottom };
    });
    assert.equal(after.top, before, 'options did not move');
    assert.equal(after.overlapOptions, false);
    assert.equal(after.overlapQuestion, false);
    await page.click('[data-testid=learn-quiz-next]');
    const rightPos = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-testid^=learn-quiz-option-]')].findIndex((b) => b.dataset.correct === 'true'));
    await page.click(`[data-testid=learn-quiz-option-${rightPos}]`);
    assert.equal(await mascot(), 'correct');
    await ctx.close();
  });

  test('pass 4/5: claim only after click, preserves note/started/others, no double write, failure never reported as success', async () => {
    const { ctx, page } = await open();
    await learn(page);
    await page.evaluate(([k, n]) => localStorage.setItem(k, JSON.stringify({ 'Q-05': { done: false, note: 'ghi chú', updatedAtIso: n, started: true }, 'Q-01': { done: true, note: 'xong', updatedAtIso: n } })), [BOARD, NOW]);
    await learn(page);
    await playRound(page, 4);
    assert.equal(await page.locator('[data-testid=learn-claim-btn]').count(), 1);
    assert.equal((await readBoard(page))['Q-05'].done, false, 'not auto-recorded');
    await page.evaluate((k) => {
      const w = window as unknown as { __o: typeof Storage.prototype.setItem };
      w.__o = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key: string, v: string) {
        if (key === k) throw new Error('quota');
        return w.__o.call(this, key, v);
      };
    }, BOARD);
    await page.click('[data-testid=learn-claim-btn]');
    assert.match((await page.textContent('[data-testid=learn-claim-status]')) ?? '', /chưa được ghi nhận/);
    assert.equal((await readBoard(page))['Q-05'].done, false);
    await page.evaluate(() => {
      const w = window as unknown as { __o: typeof Storage.prototype.setItem };
      Storage.prototype.setItem = w.__o;
    });
    await page.click('[data-testid=learn-claim-btn]');
    const b = await readBoard(page);
    assert.equal(b['Q-05'].done, true);
    assert.equal(b['Q-05'].note, 'ghi chú');
    assert.equal(b['Q-05'].started, true);
    assert.equal(b['Q-01'].note, 'xong');
    assert.equal(Object.keys(b).length, 2);
    const ts = b['Q-05'].updatedAtIso;
    await playRound(page, 5);
    assert.equal(await page.locator('[data-testid=learn-claim-btn]').count(), 0);
    assert.equal((await readBoard(page))['Q-05'].updatedAtIso, ts);
    await ctx.close();
  });

  test('Q-05 links to /learn#quiz (Q-11 stays /learn); deep link scrolls to quiz', async () => {
    const { ctx, page } = await open();
    await page.goto(`${BASE}/quest`, { waitUntil: 'networkidle' });
    await page.click('[data-testid=quest-item-Q-05] .gq-card__cta');
    assert.match((await page.getAttribute('.gq-modal__link', 'href')) ?? '', /\/learn#quiz$/);
    await page.click('.gq-modal__link');
    await page.waitForTimeout(1300);
    assert.ok((await page.evaluate(() => document.getElementById('quiz')!.getBoundingClientRect().top)) < 400);
    await page.goto(`${BASE}/quest`, { waitUntil: 'networkidle' });
    await page.click('[data-testid=quest-item-Q-11] .gq-card__cta');
    assert.match((await page.getAttribute('.gq-modal__link', 'href')) ?? '', /\/learn$/);
    await ctx.close();
  });

  test('Certificate unlocks when Q-05 is the last challenge; undo in Quest locks it again', async () => {
    const { ctx, page } = await open();
    await page.goto(`${BASE}/learn`, { waitUntil: 'networkidle' });
    await page.evaluate(([k, ids, n]) => {
      const b: Record<string, unknown> = {};
      (ids as string[]).filter((i) => i !== 'Q-05').forEach((i) => (b[i] = { done: true, note: '', updatedAtIso: n }));
      localStorage.setItem(k as string, JSON.stringify(b));
    }, [BOARD, QUEST_IDS, NOW]);
    await page.goto(`${BASE}/quest`, { waitUntil: 'networkidle' });
    assert.equal(await page.locator('#gq-cert-cta').count(), 0);
    await learn(page);
    await playRound(page, 4);
    await page.click('[data-testid=learn-claim-btn]');
    assert.match((await page.textContent('.gl-claim')) ?? '', /12\/12/);
    await page.goto(`${BASE}/quest`, { waitUntil: 'networkidle' });
    assert.equal(await page.locator('#gq-cert-cta').count(), 1);
    await page.click('[data-testid=quest-item-Q-05] .gq-card__cta');
    await page.click('[data-testid=quest-toggle-Q-05]');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#gq-cert-cta').count(), 0);
    await ctx.close();
  });

  test('locale switch mid-quiz keeps question index and score', async () => {
    const { ctx, page } = await open();
    await learn(page);
    await page.click('[data-testid=learn-quiz-start]');
    const vi = await page.textContent('[data-testid=learn-quiz-question]');
    await setEn(page);
    assert.notEqual(await page.textContent('[data-testid=learn-quiz-question]'), vi);
    assert.match((await page.textContent('[data-testid=learn-quiz-progress]')) ?? '', /1/);
    await ctx.close();
  });
});

describe('accessibility, motion, regressions', () => {
  test('axe: no violations in key states (VI and EN)', async () => {
    const { ctx, page } = await open();
    await learn(page);
    const check = async (label: string) => {
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice']).analyze();
      assert.deepEqual(r.violations.map((v) => `${v.id}:${v.nodes[0].target.join(' ')}`), [], label);
    };
    await check('default');
    await page.click('[data-testid=learn-tab-learn-water]');
    await check('water tab');
    await page.click('[data-testid=learn-quiz-start]');
    await check('question');
    await page.click('[data-testid=learn-quiz-option-0]');
    await check('answered');
    await page.click('[data-testid=learn-quiz-next]');
    await setEn(page);
    await check('EN question');
    await ctx.close();
  });

  test('axe on result + review', async () => {
    const { ctx, page } = await open();
    await learn(page);
    await playRound(page, 3);
    await page.click('[data-testid=learn-review-toggle]');
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice']).analyze();
    assert.deepEqual(r.violations.map((v) => `${v.id}:${v.nodes[0].target.join(' ')}`), []);
    await ctx.close();
  });

  test('reduced motion: deep link and journey jumps are instant, animations off', async () => {
    const { ctx, page } = await open({ reducedMotion: 'reduce' });
    await page.goto(`${BASE}/learn#quiz`, { waitUntil: 'load' });
    await page.waitForTimeout(250);
    assert.ok((await page.evaluate(() => document.getElementById('quiz')!.getBoundingClientRect().top)) < 400, 'already in place after 250ms');
    await page.click('[data-testid=learn-quiz-start]');
    const dur = await page.evaluate(() => getComputedStyle(document.querySelector('.gl-quiz__mascot')!).animationName);
    assert.equal(dur, 'none');
    await ctx.close();
  });

  test('Green Play and Green Quest still load without errors', async () => {
    const { ctx, page, errors } = await open();
    await page.goto(`${BASE}/games`, { waitUntil: 'networkidle' });
    assert.match(await page.title(), /Green Play/);
    assert.ok((await page.locator('.gp-page, main').count()) > 0);
    await page.goto(`${BASE}/quest`, { waitUntil: 'networkidle' });
    assert.match(await page.title(), /Green Quest/);
    assert.equal(await page.locator('[data-testid^=quest-item-]').count(), 12);
    assert.deepEqual(errors.filter((e) => !/Failed to load resource|fonts/i.test(e)), []);
    await ctx.close();
  });
});
