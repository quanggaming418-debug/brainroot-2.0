import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import {
  DEFAULT_SITE_ORIGIN,
  INDEXABLE_ROUTES,
  OQV2_PLAY_ROUTE,
  buildAbsoluteUrl,
  getIndexableRoutes,
  isIndexableRoute,
  renderRobotsTxt,
  renderSitemapXml,
  resolveSiteOrigin,
  sanitizeOrigin,
} from '../src/utils/seoRoutes';
import { NOT_FOUND_TITLE, getRouteDocumentTitle } from '../src/utils/routeNavigation';
import { buildContentSecurityPolicy, buildHeadersFile, cspHash } from '../scripts/security-headers';

test('P-2: sitemap/indexable routes follow the build mode and exclude gallery routes', () => {
  assert.deepEqual([...getIndexableRoutes(false)], [...INDEXABLE_ROUTES]);
  assert.ok(!getIndexableRoutes(false).includes(OQV2_PLAY_ROUTE), 'OFF build must not list the V2 route');
  assert.ok(getIndexableRoutes(true).includes(OQV2_PLAY_ROUTE), 'DEMO/FULL list the V2 route');
  for (const mode of [false, true]) {
    for (const hidden of ['/screenshots', '/screenshots-16-9', '/games/fact-act', '/games/o-an-quan-xanh', '/khong-ton-tai']) {
      assert.equal(isIndexableRoute(hidden, mode), false, `${hidden} must not be indexable`);
    }
  }
  assert.equal(isIndexableRoute('/games/', false), true, 'trailing slash is normalised');
  assert.equal(isIndexableRoute(OQV2_PLAY_ROUTE, false), false);
});

test('P-2: site origin is only emitted when valid or on Cloudflare Pages', () => {
  assert.equal(resolveSiteOrigin({}), '');
  assert.equal(resolveSiteOrigin({ CF_PAGES: '1' }), DEFAULT_SITE_ORIGIN);
  assert.equal(resolveSiteOrigin({ VITE_SITE_URL: 'https://example.org/' }), 'https://example.org');
  assert.equal(resolveSiteOrigin({ VITE_SITE_URL: 'http://example.org', CF_PAGES: '1' }), '', 'invalid explicit value is not guessed');
  assert.equal(sanitizeOrigin('https://example.org/path'), '');
  assert.equal(sanitizeOrigin('javascript:alert(1)'), '');
});

test('P-2: absolute URLs, sitemap and robots.txt respect the base path', () => {
  assert.equal(buildAbsoluteUrl('https://x.test', '/', '/'), 'https://x.test/');
  assert.equal(buildAbsoluteUrl('https://x.test', '/', '/games/'), 'https://x.test/games');
  assert.equal(buildAbsoluteUrl('https://x.test', '/brainroot-2.0/', '/'), 'https://x.test/brainroot-2.0/');
  assert.equal(buildAbsoluteUrl('https://x.test', '/brainroot-2.0/', '/quest'), 'https://x.test/brainroot-2.0/quest');
  const xml = renderSitemapXml('https://x.test', '/', getIndexableRoutes(false));
  assert.equal((xml.match(/<loc>/g) ?? []).length, INDEXABLE_ROUTES.length);
  assert.ok(!/screenshots|o-an-quan-xanh/.test(xml));
  const robots = renderRobotsTxt('https://x.test', '/');
  assert.match(robots, /^User-agent: \*$/m);
  assert.match(robots, /^Disallow: \/screenshots$/m);
  assert.match(robots, /^Sitemap: https:\/\/x\.test\/sitemap\.xml$/m);
  assert.ok(!/Sitemap:/.test(renderRobotsTxt('', '/')), 'no sitemap line without an origin');
});

test('P-2: CSP has no wildcard, no unsafe-eval, no unsafe-inline for scripts and (since P-3) no third-party host at all', () => {
  const hash = cspHash('a{}');
  const csp = buildContentSecurityPolicy({ inlineStyleHashes: [hash] });
  assert.ok(!/\*/.test(csp), 'no wildcard');
  assert.ok(!/unsafe-eval/.test(csp));
  assert.ok(!/unsafe-inline/.test(csp), 'no unsafe-inline anywhere: inline <style> is hash-allowed');
  assert.match(csp, /script-src 'self'(;|$)/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.ok(csp.includes(hash));
  const hosts = [...csp.matchAll(/https:\/\/[a-z.]+/g)].map((m) => m[0]);
  assert.deepEqual(hosts, [], 'fonts are self-hosted (P-3): no external origin in the CSP');
  assert.match(csp, /font-src 'self' data:(;|$)/);
  assert.match(csp, /style-src 'self' 'sha256-[A-Za-z0-9+/=]+'(;|$)/);
});

test('P-2: _headers file carries the security headers and noindex for the screenshot gallery', () => {
  const file = buildHeadersFile({ inlineStyleHashes: [] });
  for (const name of ['Content-Security-Policy', 'X-Content-Type-Options: nosniff', 'Referrer-Policy', 'Permissions-Policy', 'X-Frame-Options: DENY']) {
    assert.ok(file.includes(name), `${name} present`);
  }
  assert.match(file, /\/screenshots-16-9\/\*\n {2}X-Robots-Tag: noindex/);
});

test('P-2: with the V2 flag OFF the V2 play route keeps the not-found title (no title for a route that does not exist)', () => {
  assert.equal(getRouteDocumentTitle(OQV2_PLAY_ROUTE), NOT_FOUND_TITLE);
});

test('P-2 closeout: provenance manifests are kept in reference/, never served from public/', () => {
  const walk = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
  const published = walk('public').filter((file) => /manifest.*\.json$/i.test(file));
  assert.deepEqual(published, [], 'no *manifest*.json under public/ (provenance/rights notes must not ship)');
  for (const kept of ['reference/green-play/vis-006-asset-manifest.json', 'reference/green-play/vis-008-asset-manifest.json', 'reference/hero-v4/assets/asset-manifest.json']) {
    assert.ok(existsSync(kept), `${kept} preserved`);
  }
});
