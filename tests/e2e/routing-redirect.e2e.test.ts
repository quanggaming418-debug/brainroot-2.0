/**
 * Compatibility redirects for the two removed game intro pages (Desktop UI/UX Closeout, 02/12/2026). Run with `npm run test:e2e`
 * (own Vite dev server, port 5194; the dev server mirrors FULL, so Ô ăn quan V2 is enabled here).
 *  - /games/fact-act        → /games/fact-act/play
 *  - /games/o-an-quan-xanh  → /games/o-an-quan-xanh/play (V2 on); /games when V2 is off (covered by the OFF build smoke, not here)
 *  - the footer and the play pages no longer link to the removed pages.
 */
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { chromium, type Browser } from 'playwright';
import { createServer, type ViteDevServer } from 'vite';

const PORT = 5194;
const BASE = `http://localhost:${PORT}/brainroot-2.0`;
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

async function visit(path: string) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript('window.__name = function (f) { return f; };');
  const page = await ctx.newPage();
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForSelector('.site-header', { timeout: 60000 });
  return { ctx, page };
}

describe('removed intro pages redirect', () => {
  test('/games/fact-act → /games/fact-act/play (history entry replaced)', async () => {
    const { ctx, page } = await visit('/games/fact-act');
    await page.waitForURL(/\/games\/fact-act\/play$/, { timeout: 30000 });
    assert.equal(new URL(page.url()).pathname, '/brainroot-2.0/games/fact-act/play');
    await page.waitForSelector('[data-testid="tod-btn-play"]', { timeout: 30000 });
    await page.goBack();
    assert.equal(page.url(), 'about:blank', 'redirect must replace the old URL, not push a second entry');
    await ctx.close();
  });

  test('/games/o-an-quan-xanh → /games/o-an-quan-xanh/play when V2 is enabled', async () => {
    const { ctx, page } = await visit('/games/o-an-quan-xanh');
    await page.waitForURL(/\/games\/o-an-quan-xanh\/play$/, { timeout: 30000 });
    assert.equal(new URL(page.url()).pathname, '/brainroot-2.0/games/o-an-quan-xanh/play');
    await ctx.close();
  });

  test('no internal link points at the removed pages (footer, header, play page)', async () => {
    for (const path of ['/', '/games', '/games/fact-act/play']) {
      const { ctx, page } = await visit(path);
      await page.waitForTimeout(800);
      const hrefs = await page.evaluate(() =>
        [...document.querySelectorAll('a[href]')].map((a) => (a as HTMLAnchorElement).getAttribute('href') ?? ''),
      );
      const bad = hrefs.filter((h) => /\/games\/(fact-act|o-an-quan-xanh)\/?$/.test(h.split('#')[0].split('?')[0]));
      assert.deepEqual(bad, [], `${path} still links to a removed page`);
      await ctx.close();
    }
  });

  test('unknown routes still show the 404 page', async () => {
    const { ctx, page } = await visit('/khong-ton-tai');
    assert.equal(await page.evaluate(() => document.querySelector('.site-header')!.classList.contains('site-header--solid')), true);
    await ctx.close();
  });
});
