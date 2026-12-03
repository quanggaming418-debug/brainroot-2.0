/**
 * /about "A World That Grows" (About Brainroot Redesign Final DesignKit, Phase 4: five scenes).
 * Replaces the six-chapter "Roots of Brainroot" tests; the 300vh scroll story and the learning tabs/card deck are gone on purpose.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  ABOUT_ASSETS,
  ABOUT_ENDING,
  ABOUT_HERO,
  ABOUT_SCENES,
  ABOUT_STORY,
  ABOUT_WORKSHOP,
  ABOUT_WORLD,
  type Bilingual,
} from '../src/data/about';

function collectBilingual(value: unknown, out: Bilingual[] = []): Bilingual[] {
  if (value && typeof value === 'object') {
    const o = value as Record<string, unknown>;
    if (typeof o.vi === 'string' && typeof o.en === 'string') out.push(o as unknown as Bilingual);
    else for (const v of Object.values(o)) collectBilingual(v, out);
  }
  return out;
}

const ALL = { ABOUT_SCENES, ABOUT_HERO, ABOUT_STORY, ABOUT_WORLD, ABOUT_WORKSHOP, ABOUT_ENDING };
const sha = (file: string) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const ABOUT_FILES = fs.readdirSync('src/features/about').filter((f) => f.endsWith('.tsx'));

test('About: slogan, story steps, modules and scene content follow the kit copy', () => {
  assert.equal(ABOUT_HERO.title, 'From Brainrot to Brainroot.');
  assert.equal(ABOUT_HERO.titleLines.join(' '), ABOUT_HERO.title);
  assert.equal(ABOUT_ENDING.slogan, 'From Brainrot to Brainroot.');
  assert.deepEqual(ABOUT_STORY.steps.map((s) => s.title.vi), ['Lướt qua', 'Giữ lại', 'Bén rễ']);
  assert.deepEqual(ABOUT_STORY.steps.map((s) => s.id), ['scroll', 'keep', 'root']);
  assert.deepEqual(ABOUT_WORLD.method.map((s) => s.id), ['explore', 'experience', 'act']);
  assert.deepEqual(ABOUT_WORLD.modules.map((m) => m.name), ['Green Play', 'Green Quest', 'Green Learn', 'Green Connect']);
  assert.deepEqual(ABOUT_WORKSHOP.products.map((p) => p.id), ['truth-or-dare', 'o-an-quan']);
  assert.deepEqual(ABOUT_ENDING.mascots.map((m) => m.name), ['Brainie', 'Rootie']);
  assert.equal(ABOUT_ENDING.audience.length, 3);
  assert.equal(Object.keys(ABOUT_SCENES).length, 5);
});

test('About map: four equal links on the kit anchors, router paths, no ranking', () => {
  assert.deepEqual(
    ABOUT_WORLD.modules.map((m) => [m.id, m.route, m.x, m.y]),
    [
      ['play', '/games', 0.19, 0.37],
      ['quest', '/quest', 0.81, 0.34],
      ['learn', '/learn', 0.19, 0.78],
      ['connect', '/connect', 0.8, 0.79],
    ],
  );
  const css = fs.readFileSync('src/styles/about-world.css', 'utf8');
  assert.match(css, /aspect-ratio:\s*1672 \/ 941/, 'native map ratio');
  assert.doesNotMatch(css, /\.aw-map__img[^}]*object-fit:\s*cover/, 'the map is never cropped');
  assert.doesNotMatch(css, /\.aw-pin--/, 'no per-module styling: the four links are equal');
});

test('About: every UI string has Vietnamese and English text (only proper names and the slogan may be identical)', () => {
  const all = collectBilingual(ALL);
  assert.ok(all.length > 40, `expected many bilingual strings, got ${all.length}`);
  const sameOk = new Set(['Brainroot — Truth or Dare']);
  for (const b of all) {
    assert.ok(b.vi.trim().length > 0 && b.en.trim().length > 0, JSON.stringify(b));
    if (!sameOk.has(b.vi)) assert.notEqual(b.vi, b.en, `untranslated: ${JSON.stringify(b)}`);
  }
  for (const step of ABOUT_STORY.steps) assert.ok(step.alt.vi && step.alt.en, 'stage description in both languages');
});

test('About: no unapproved content — no origin story claims, team, partners, achievements, numbers, card text or CTA', () => {
  const json = JSON.stringify(ALL);
  assert.doesNotMatch(json, /\?(?!")|\d+\s?%|n=\d|khảo sát|survey|giải thưởng|award|Truth:|Dare:|luật chơi|rules?:/i);
  assert.doesNotMatch(json, /đội ngũ|thành viên|đối tác|partner|thành tích|achievement|team\b|ULIS|hackathon|thành lập|founded|since \d{4}/i);
  // The "take root" step is an editorial metaphor and must not be written up as the origin of the name.
  assert.doesNotMatch(json, /tên gọi|ý nghĩa của tên|the name means|stands for/i);
  // Prototype-only notes from the kit must not ship.
  assert.doesNotMatch(json, /PHASE 4|BẢN DUYỆT|DESIGN REVIEW|ảnh tham chiếu|snapshot|reference/i);
  for (const file of ABOUT_FILES) {
    const src = fs.readFileSync(path.join('src/features/about', file), 'utf8');
    assert.doesNotMatch(src, /truthOrDareCards|APPROVED_PUBLIC_CARDS|internal-data|cards\.internal|virtual:oqv2-deck/, `${file}: no card data`);
    assert.doesNotMatch(src, /gp-button|mailto:|<form|<input|localStorage|sessionStorage/, `${file}: no CTA, form or storage`);
    // Links exist only in the map; the breadcrumb comes from the shared component.
    if (file !== 'AboutWorld.tsx') assert.doesNotMatch(src, /<Link|<a\s/, `${file}: no link`);
  }
  const world = fs.readFileSync('src/features/about/AboutWorld.tsx', 'utf8');
  assert.equal((world.match(/<Link\b/g) ?? []).length, 1, 'one Link element, rendered once per module');
  const page = fs.readFileSync('src/pages/AboutPage.tsx', 'utf8');
  assert.doesNotMatch(page, /<Link|gp-button|news|mailto|ABOUT_INVITE/);
});

test('About assets: all exist under public/; panoramas, map, seedling and mascots match the kit manifest bytes', () => {
  for (const a of Object.values(ABOUT_ASSETS)) {
    assert.ok(fs.existsSync(path.join('public', a.replace(/^\/+/, ''))), `missing ${a}`);
  }
  assert.equal(sha('public/assets/about-v5/environment/hero-valley.webp'), '811554ecc1e2f9005ba4907ddcaf20e15a8db9d3f5173136c78cf5a5a6661acf');
  assert.equal(sha('public/assets/about-v5/environment/ending-valley.webp'), '4b710a1512021566f036de1e934a341d83c0eaeac81059ec147a8c8ebb7c44d8');
  assert.equal(sha('public/assets/about-v5/map/world-diorama.webp'), '906213325bc277d5e41fe685f4a0314f5516f923aa3cb9eba0fcabea771b2122');
  assert.equal(sha('public/assets/about-v5/transform/sprout-painterly.webp'), '76c9c3df2c6b930e60b984d374ca26c96d848e606da2d132f98634f0f570fed9');
  assert.equal(sha('public/assets/about-v5/transform/roots.svg'), '86b23969bdc7f2b68a2c53b23d13cdccf5ee2f43e14ca3a720ab2bab844b5ce8');
  assert.equal(sha(path.join('public', ABOUT_ASSETS.brainie)), '9aa5b4a74ccca8c9ad096e9f7bb4cc6113b640abc00168b07c83c8904bd11b7a');
  assert.equal(sha(path.join('public', ABOUT_ASSETS.rootie)), 'a3bc17c481e8a16432db86a6b31d62e40efc48bc0f39de2a7a6bd2a2c99882a7');
  const copied = fs.readdirSync('public/assets/about-v5', { recursive: true }).map(String);
  assert.ok(!copied.some((f) => /\.(md|zip|pdf|json)$/i.test(f)), 'no internal kit files in public/assets/about-v5');
  assert.ok(!copied.some((f) => /fallback|reveal-art|journal-closed|media-0\d\.svg|header-brand/.test(f)), 'review/fallback files are not shipped');
  assert.equal(fs.existsSync('public/assets/about-v4/take-root.webp'), false, 'the old take-root artwork is not shipped');
});

test('About products use images the site already shows (no concept art); the board art stays gated for OFF builds', () => {
  const src = fs.readFileSync('src/features/about/AboutWorkshop.tsx', 'utf8');
  assert.match(src, /OAN_QUAN_BOARD_ART/);
  assert.match(src, /ABOUT_ASSETS\.deck/);
  assert.equal(ABOUT_ASSETS.deck, '/assets/hero-v4/fact-act-deck.webp');
  assert.doesNotMatch(src, /vis-008|concept/i);
  assert.doesNotMatch(src, /o-an-quan-board\.webp/, 'imported through greenPlayLibraryArt (OFF gate), never directly');
  assert.match(src, /art \? \(/, 'text-only sheet when the image is unavailable (no placeholder)');
});

test('About React: no scroll-jacking, listeners and frames cleaned up, stage driven by buttons only', () => {
  for (const file of ABOUT_FILES) {
    const src = fs.readFileSync(path.join('src/features/about', file), 'utf8');
    const adds = (src.match(/addEventListener\(/g) ?? []).length;
    const removes = (src.match(/removeEventListener\(/g) ?? []).length;
    assert.equal(adds, removes, `${file}: every addEventListener has a removeEventListener`);
    if (/requestAnimationFrame\(/.test(src)) assert.match(src, /cancelAnimationFrame\(/, `${file} cancels rAF`);
    assert.doesNotMatch(src, /wheel|touchmove|scrollTo|scrollIntoView|setInterval|setTimeout|IntersectionObserver/, `${file}: no scroll-jacking, timers or autoplay`);
  }
  const stage = fs.readFileSync('src/features/about/AboutTransformation.tsx', 'utf8');
  for (const token of ['aria-pressed', 'aria-live="polite"', "'ArrowRight'", "'ArrowLeft'", "'Home'", "'End'", 'type="button"', 'role="group"', 'data-step={step}']) {
    assert.ok(stage.includes(token), `stage missing ${token}`);
  }
  assert.doesNotMatch(stage, /role="tab"/, 'buttons, not tabs');
  // The stage layers are always in the DOM (never unmounted between states).
  assert.match(stage, /MEDIA\.map/);
  assert.doesNotMatch(stage, /step === \d \? <|step !== \d \? </, 'no conditional rendering of layers');
});

test('About styles: scoped, reduced-motion aware, no sticky or long scroll track, old styles and files gone', () => {
  const css = fs.readFileSync('src/styles/about-world.css', 'utf8');
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}]+(?=\{)/g) ?? [];
  for (const sel of rules) {
    const s = sel.trim();
    if (!s || s.startsWith('@') || /^(from|to|\d+%)/.test(s)) continue;
    // The only unscoped rule is the brand pill over the hero (same treatment as the other overlay-header pages).
    if (s === '.app-shell:has(.about-world) .brand') continue;
    const topLevel = s.replace(/:where([^)]*)/g, ':where()');
    assert.ok(topLevel.split(',').every((part) => part.trim().startsWith('.about-world')), `unscoped selector: ${s}`);
  }
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(css, /position:\s*sticky|300vh|100vh/);
  const styles = fs.readFileSync('src/styles.css', 'utf8');
  assert.match(styles, /about-world\.css/);
  assert.doesNotMatch(styles, /about-v43\.css|about-v3\.css/);
  assert.equal(fs.existsSync('src/styles/about-v43.css'), false);
  for (const gone of ['AboutLearning', 'AboutStory', 'AboutHero', 'AboutMascots', 'AboutProducts']) {
    assert.equal(fs.existsSync(`src/features/about/${gone}.tsx`), false, `${gone}.tsx was replaced by the five scene components`);
  }
  assert.deepEqual(ABOUT_FILES.sort(), ['AboutEnding.tsx', 'AboutOpening.tsx', 'AboutTransformation.tsx', 'AboutWorkshop.tsx', 'AboutWorld.tsx']);
});
