import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import {
  OAN_QUAN_FALLBACK_ROUTE,
  OAN_QUAN_PLAY_ROUTE,
  TRUTH_OR_DARE_PLAY_ROUTE,
  getGreenPlayLibraryCards,
  getGreenPlayLibraryIntro,
  type GreenPlayBuildMode,
} from '../src/data/greenPlayLibrary';

const MODES: readonly GreenPlayBuildMode[] = ['off', 'demo', 'full', 'dev'];

test('BR-T047 library always lists exactly two games in the same order', () => {
  for (const locale of ['vi', 'en'] as const) {
    for (const mode of MODES) {
      const cards = getGreenPlayLibraryCards(locale, mode);
      assert.deepEqual(cards.map((card) => card.id), ['truth-or-dare', 'o-an-quan-xanh']);
    }
  }
});

test('BR-T047 Truth or Dare CTA goes straight to the play route in every mode', () => {
  for (const mode of MODES) {
    const [tod] = getGreenPlayLibraryCards('vi', mode);
    assert.equal(tod.cta.to, TRUTH_OR_DARE_PLAY_ROUTE);
    assert.equal(tod.cta.label, 'Chơi ngay');
    assert.equal(tod.edition, 'Bản chơi thử · 20/63 thẻ');
  }
});

test('BR-T047 Ô ăn quan V2 links to /play only when the V2 flag is on; OFF falls back to the detail route', () => {
  const off = getGreenPlayLibraryCards('vi', 'off')[1];
  assert.equal(off.cta.to, OAN_QUAN_FALLBACK_ROUTE);
  assert.equal(off.cta.label, 'Khám phá trò chơi');
  assert.equal(off.edition, null);
  assert.equal(off.artwork, 'neutral');
  assert.equal(off.artworkAlt, '');

  for (const mode of ['demo', 'full', 'dev'] as const) {
    const card = getGreenPlayLibraryCards('vi', mode)[1];
    assert.equal(card.cta.to, OAN_QUAN_PLAY_ROUTE);
    assert.equal(card.cta.label, 'Chơi ngay');
    assert.equal(card.artwork, 'board');
  }
});

test('BR-T047 "100 thẻ / 100 cards" is only claimed by the FULL build', () => {
  assert.equal(getGreenPlayLibraryCards('vi', 'full')[1].edition, 'Bản chơi thử · 100 thẻ');
  assert.equal(getGreenPlayLibraryCards('en', 'full')[1].edition, 'Playtest · 100 cards');
  for (const mode of ['off', 'demo', 'dev'] as const) {
    for (const locale of ['vi', 'en'] as const) {
      const text = JSON.stringify(getGreenPlayLibraryCards(locale, mode));
      assert.doesNotMatch(text, /100 (thẻ|cards)/, `${mode}/${locale}`);
    }
  }
  assert.equal(getGreenPlayLibraryCards('vi', 'demo')[1].edition, 'Bản chơi thử · Thẻ mẫu');
  assert.equal(getGreenPlayLibraryCards('en', 'demo')[1].edition, 'Playtest · Sample cards');
});

test('BR-T047 VI/EN copy is complete and each CTA has its own accessible name', () => {
  for (const locale of ['vi', 'en'] as const) {
    const intro = getGreenPlayLibraryIntro(locale);
    assert.equal(intro.title, 'Green Play');
    assert.ok(intro.eyebrow && intro.intro && intro.libraryLabel);
    for (const mode of MODES) {
      const cards = getGreenPlayLibraryCards(locale, mode);
      const names = cards.map((card) => card.cta.accessibleName);
      assert.equal(new Set(names).size, 2);
      for (const card of cards) assert.ok(card.cta.accessibleName.includes(card.title));
    }
  }
  assert.notEqual(getGreenPlayLibraryIntro('vi').intro, getGreenPlayLibraryIntro('en').intro);
  assert.equal(getGreenPlayLibraryCards('en', 'full')[0].cta.label, 'Play now');
  assert.equal(getGreenPlayLibraryCards('en', 'off')[1].cta.label, 'Explore game');
});

test('BR-T047 runtime assets match the approved DesignKit manifest (SHA-256)', () => {
  const expected: Record<string, string> = {
    // Updated for the Truth or Dare Final redesign: the cream mock card was replaced by the original card back (was f59d0d29…).
    'public/assets/green-play/br-t048/games/truth-or-dare.webp': 'de73f9ed9529af8179b9fab7faa6f59bc574656311cb24e85bf44e7d8365c80c',
    'public/assets/green-play/br-t048/background/green-play-community-garden.webp': '895b4c9fcea783bbc5ed3938b72f809d3522c77723c89d689a9a35a5668c65fc',
    'public/assets/green-play/br-t047/mascots/brainie-peeking.webp': '75fbd66bc3a4fff4499941e041f651bb87725c4801ec249b009c9ce6243800ab',
    'public/assets/green-play/br-t047/mascots/brainie-greeting.webp': '9aa5b4a74ccca8c9ad096e9f7bb4cc6113b640abc00168b07c83c8904bd11b7a',
    'public/assets/green-play/br-t047/mascots/rootie-peeking.webp': '5fd5eea0f4f3c2517491b6c1c43b8f1b1e5c1e32f838aff20f54bb0403c21452',
    'public/assets/green-play/br-t047/mascots/rootie-greeting.webp': 'a3bc17c481e8a16432db86a6b31d62e40efc48bc0f39de2a7a6bd2a2c99882a7',
    // Gated V2 board artwork lives in src/ so OFF builds never emit it.
    'src/assets/green-play-library/o-an-quan-board.webp': '8f0d02da28803951aefc926a9eeeebb62c7f1071d733c71e9cd334bb174853b6',
  };
  for (const [path, sha] of Object.entries(expected)) {
    assert.ok(existsSync(path), path);
    assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'), sha, path);
  }
  for (const svg of Object.keys(expected).filter((path) => path.endsWith('.svg'))) {
    assert.doesNotMatch(readFileSync(svg, 'utf8'), /<script|xlink:href|href=|@import/i, svg);
  }
  assert.equal(existsSync('public/assets/green-play/br-t047/game-thumbnails/o-an-quan-v2.webp'), false);
});

test('BR-T047 /games page has no hero banner, Phygital, featured or return sections', () => {
  const page = readFileSync('src/pages/GameLibraryPage.tsx', 'utf8');
  assert.match(page, /<h1 className="gpl-intro__title">/);
  assert.equal((page.match(/<h1/g) ?? []).length, 1);
  assert.doesNotMatch(page, /Phygital|phygital|PavilionBanner|GameProductShowcase|gp-return-band|vis-00[68]/);
  assert.doesNotMatch(readFileSync('src/components/games/GameLibraryCard.tsx', 'utf8'), /vis-008/);
});
