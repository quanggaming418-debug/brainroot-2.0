import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { QUEST_CHALLENGES } from '../src/data/quests';
import {
  EXPECTED_QUEST_IDS,
  certificateFilename,
  formatIssueDate,
  getCertificateEligibility,
  localIssueDate,
  normalizeRecipient,
  validateRecipient,
} from '../src/features/quest/certificate/certificatePolicy';
import { setChallengeDone, setChallengeStarted, createEmptyBoard } from '../src/features/quest/questBoard';

const ids = EXPECTED_QUEST_IDS;
const full = Object.fromEntries(ids.map((id) => [id, { done: true, note: 'private', started: true }]));

test('Green Explorer eligibility: only the 12 canonical IDs with done === true unlock', () => {
  assert.deepEqual(QUEST_CHALLENGES.map((c) => c.id), [...ids], 'quest data still has the 12 canonical IDs');
  assert.equal(getCertificateEligibility(full, ids).eligible, true);
  for (let i = 0; i < 12; i += 1) {
    assert.equal(getCertificateEligibility({ ...full, [ids[i]]: { done: false }, fake: { done: true } }, ids).eligible, false);
  }
  assert.equal(getCertificateEligibility(full, [...ids.slice(0, 11), ids[0]]).eligible, false, 'duplicate IDs fail closed');
  assert.equal(getCertificateEligibility(full, ids.slice(0, 11)).eligible, false, 'changed ID list fails closed');
  assert.equal(getCertificateEligibility({ ...full, 'Q-12': { done: 'true' } }, ids).eligible, false);
  assert.equal(getCertificateEligibility({}, ids).remaining, 12);
});

test('Green Explorer eligibility follows the real board helpers: started never counts, undo locks again', () => {
  let board = createEmptyBoard();
  for (const id of ids) board = setChallengeStarted(board, id, true, '2026-11-30T00:00:00.000Z');
  assert.equal(getCertificateEligibility(board, ids).eligible, false);
  for (const id of ids) board = setChallengeDone(board, id, true, '2026-11-30T00:00:00.000Z');
  assert.equal(getCertificateEligibility(board, ids).eligible, true);
  board = setChallengeDone(board, 'Q-07', false, '2026-11-30T00:00:00.000Z');
  assert.deepEqual(getCertificateEligibility(board, ids), { eligible: false, done: 11, remaining: 1 });
});

test('Green Explorer name validation: NFC, 1–80 code points, no control/bidi, Vietnamese kept, HTML is literal text', () => {
  assert.equal(normalizeRecipient('  Nguyễn  Minh Anh  '), 'Nguyễn Minh Anh');
  assert.equal(normalizeRecipient('Nguyễn'), 'Nguyễn', 'decomposed input is normalized to NFC');
  for (const bad of ['', '  ', 'a'.repeat(81), 'a‮b', 'a\nb', '🌿']) assert.equal(normalizeRecipient(bad), null);
  assert.deepEqual(validateRecipient('a'.repeat(81)), { ok: false, reason: 'too_long' });
  assert.deepEqual(validateRecipient(''), { ok: false, reason: 'empty' });
  assert.deepEqual(validateRecipient('a‮b'), { ok: false, reason: 'invalid' });
  assert.equal(normalizeRecipient('<script>alert(1)</script>'), '<script>alert(1)</script>');
  assert.equal(normalizeRecipient('a'.repeat(80))?.length, 80);
});

test('Green Explorer date + filename: local calendar date, strict formatter, name never in filename', () => {
  assert.equal(localIssueDate(new Date(2026, 10, 30, 0, 5)), '2026-11-30');
  assert.equal(localIssueDate(new Date(2026, 10, 30, 23, 59)), '2026-11-30');
  assert.match(formatIssueDate('2026-11-30', 'vi'), /30\/11\/2026/);
  assert.equal(formatIssueDate('2026-11-30', 'en'), '30/11/2026');
  assert.throws(() => formatIssueDate('2026-02-30', 'vi'));
  assert.equal(certificateFilename('vi', 'pdf'), 'Brainroot-Green-Explorer-vi.pdf');
  assert.equal(certificateFilename('en', 'png'), 'Brainroot-Green-Explorer-en.png');
});

test('Green Explorer privacy: certificate code never touches storage, network or analytics', () => {
  const dir = 'src/features/quest/certificate';
  for (const f of fs.readdirSync(dir)) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    assert.doesNotMatch(src, /localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|sendBeacon|innerHTML|dangerouslySetInnerHTML|console\./, f);
  }
});

test('Green Explorer assets: new master + seal match the approved SHA-256; reused assets exist', () => {
  const expected: Record<string, string> = {
    'public/assets/green-quest/certificate/explorer-master.webp': '21e2f18b37e9968250aed71dcf4f25cbdf936eec811f057c8b11301afbbd932e',
    'public/assets/green-quest/certificate/explorer-seal.svg': '2a15fcc66e43184572343f361d1650be155df87e88e843ae4397f8fbe7c7c74a',
    'public/assets/aistudio/brainie_1a0fca92.webp': '1a0fca9277262f5d749d7d0b630c0e0a099cb67fba70dab91fbda9f3c917f176',
  };
  for (const [file, sha] of Object.entries(expected)) {
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'), sha, file);
  }
});
