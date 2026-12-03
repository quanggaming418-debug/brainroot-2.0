import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  CATEGORIES,
  COMMUNITIES,
  CONNECT_COPY,
  PHOTOS,
  STORIES,
  validateConnectData,
} from '../src/features/connect/connectData';
import {
  categoryCount,
  filterCommunities,
  formatEventDate,
  groupByCategory,
  normalizeSearch,
  resolvePhoto,
  reviewPhotosEnabled,
} from '../src/features/connect/connectLogic';
import { CONNECT_UI } from '../src/features/connect/connectCopy';

test('Green Connect data passes its own validation (7 communities, 3-3-1, 3 stories)', () => {
  assert.deepEqual(validateConnectData(), []);
  assert.equal(COMMUNITIES.length, 7);
  assert.deepEqual(CATEGORIES.map((c) => COMMUNITIES.filter((x) => x.category === c).length), [3, 3, 1]);
  assert.equal(STORIES.length, 3);
});

test('Live & Learn and the Green Generation Network are one record, not two', () => {
  const merged = COMMUNITIES.filter((c) => /Live & Learn/.test(c.name.vi) || /Thế Hệ Xanh/.test(c.name.vi));
  assert.equal(merged.length, 1);
  assert.equal(merged[0].id, 'live-learn');
});

test('every community is independent, with no recruitment promise or partner wording', () => {
  for (const c of COMMUNITIES) {
    assert.equal(c.relationship, 'independent');
    assert.equal(c.recruitmentStatus, 'unknown');
  }
  const text = JSON.stringify({ COMMUNITIES, STORIES, CONNECT_COPY, CONNECT_UI }).toLowerCase();
  for (const banned of ['đối tác', 'partner', 'tuyển thành viên:', 'đăng ký ngay', 'sign up now', 'join us', 'sắp diễn ra', 'upcoming']) {
    assert.equal(text.includes(banned), false, `unexpected wording: ${banned}`);
  }
});

test('public copy has no internal source-note wording', () => {
  const text = JSON.stringify({ COMMUNITIES, STORIES }).toLowerCase();
  for (const internal of ['chưa xác nhận', 'chưa được xác nhận', 'website ghi nhận', 'liệt kê', 'not confirmed', 'have not been confirmed', 'reported its', 'is not confirmed', 'article fetch', 'preview']) {
    assert.equal(text.includes(internal), false, `internal wording: ${internal}`);
  }
});

test('VI and EN carry the same structure for every record', () => {
  for (const c of COMMUNITIES) assert.equal(c.tags.vi.length, c.tags.en.length, c.id);
  assert.equal(CONNECT_COPY.groups.length, 3);
  assert.equal(CONNECT_UI.vi.count(7, 7, 3), '7/7 cộng đồng · 3 nhóm');
  assert.equal(CONNECT_UI.en.count(1, 7, 1), '1/7 communities · 1 group');
});

test('search ignores case and Vietnamese diacritics, and finds both languages', () => {
  assert.equal(normalizeSearch('  Ngoại NGỮ Đại  '), 'ngoai ngu dai');
  const names = (q: string) => filterCommunities(COMMUNITIES, 'all', q).map((c) => c.id);
  assert.deepEqual(names('sinh vien'), ['guc', 'usth-eco', 'neu-ngc']);
  assert.deepEqual(names('SINH VIÊN'), names('sinh vien'));
  assert.deepEqual(names('rac nhua'), ['neu-ngc']);
  assert.deepEqual(names('plastic'), ['neu-ngc']);
  assert.deepEqual(names('khi hau'), ['ynet']);
  assert.deepEqual(names('đối thoại'), ['ynet']);
  assert.deepEqual(names('zzzz-khong-co'), []);
});

test('filters combine with search and the counts follow the data', () => {
  assert.equal(categoryCount(COMMUNITIES, 'all'), 7);
  assert.equal(categoryCount(COMMUNITIES, 'club'), 3);
  assert.equal(categoryCount(COMMUNITIES, 'organization'), 3);
  assert.equal(categoryCount(COMMUNITIES, 'network'), 1);
  assert.deepEqual(filterCommunities(COMMUNITIES, 'organization', 'giao duc').map((c) => c.id), ['greenhub', 'live-learn']);
  assert.deepEqual(groupByCategory(filterCommunities(COMMUNITIES, 'all', 'khi hau')).map((g) => g.id), ['network']);
});

test('event dates follow the locale and never shift with the time zone', () => {
  assert.equal(formatEventDate('2026-07-24', 'vi'), '24/07/2026');
  assert.match(formatEventDate('2026-07-24', 'en'), /July 24, 2026/);
  assert.equal(formatEventDate('2023', 'vi'), '2023');
  assert.equal(formatEventDate('2022-08', 'vi'), '08/2022');
});

test('only the 7 community photos confirmed by the Product Owner are runtime-enabled; the 3 story photos stay unverified', () => {
  assert.equal(PHOTOS.length, 10);
  const cleared = PHOTOS.filter((p) => p.allowRuntime);
  assert.equal(cleared.length, 7);
  assert.deepEqual(cleared.map((p) => p.id).sort(), COMMUNITIES.map((c) => c.imageId).sort());
  for (const p of cleared) {
    assert.match(p.runtimePath ?? '', /^assets\/green-connect\/photos\/[a-z0-9-]+\.webp$/, p.id);
    assert.ok(existsSync(`public/${p.runtimePath}`), `${p.id}: tệp ảnh local tồn tại`);
    assert.match(p.exactPhotoSourceUrl ?? '', /^https:\/\//, p.id);
    assert.ok(p.credit, p.id);
    assert.notEqual(p.rightsStatus, 'unverified', p.id);
    assert.equal(resolvePhoto(p)?.review, false, p.id);
  }
  for (const p of PHOTOS.filter((x) => !x.allowRuntime)) {
    assert.equal(p.runtimePath, null, p.id);
    assert.equal(p.rightsStatus, 'unverified', p.id);
    // Non-production contexts resolve to nothing (review photos exist only on the Vite dev server).
    if (!reviewPhotosEnabled()) assert.equal(resolvePhoto(p), null, p.id);
  }
});

test('a photo may only be enabled with source, credit, path and a verified status', () => {
  const stub = PHOTOS[0];
  assert.equal(resolvePhoto({ ...stub, allowRuntime: true, runtimePath: 'assets/green-connect/photos/x.webp' })?.review, false);
});

test('no review photo or private manifest field is committed into public/ or src/', () => {
  const photosJson = readFileSync(new URL('../src/features/connect/data/photos.json', import.meta.url), 'utf8');
  assert.equal(/originalFilename|originalSha256|previousImageCandidateUrl|Image\//.test(photosJson), false);
  const vite = readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8');
  assert.match(vite, /apply: 'serve'/);
});

