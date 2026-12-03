import assert from 'node:assert/strict';
import test from 'node:test';
import { GREEN_LEARN_TOPICS } from '../src/data/learn';
import { LEARN_FACTS } from '../src/data/learnFacts';
import { QUEST_CHALLENGES } from '../src/data/quests';
import { splitFactFigures } from '../src/features/learn/highlightFigures';
import { LEARN_COPY } from '../src/features/learn/learnCopy';
import {
  LEARN_PROGRESS_KEY,
  LEARN_TOPIC_IDS,
  createDefaultLearnProgress,
  loadLearnProgress,
  parseLearnProgress,
  saveLearnProgress,
  setActiveTopic,
  setTopicRead,
  stepTopicIndex,
  tabKeyTarget,
} from '../src/features/learn/learnProgress';
import { getCertificateEligibility } from '../src/features/quest/certificate/certificatePolicy';
import {
  QUEST_BOARD_STORAGE_KEY,
  loadBoard,
  recordChallengeDone,
  setChallengeNote,
  setChallengeStarted,
  trySaveBoard,
  createEmptyBoard,
} from '../src/features/quest/questBoard';

const NOW = '2026-11-30T10:00:00.000Z';

class MemoryStorage implements Pick<Storage, 'getItem' | 'setItem'> {
  data = new Map<string, string>();
  failWrites = false;
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    if (this.failWrites) throw new Error('quota');
    this.data.set(k, v);
  }
}

test('learn progress: defaults to topic 1, nothing read', () => {
  const p = createDefaultLearnProgress();
  assert.equal(p.active, 'learn-consumption');
  assert.deepEqual(p.read, []);
  assert.deepEqual(
    LEARN_TOPIC_IDS,
    ['learn-consumption', 'learn-water', 'learn-energy', 'learn-waste', 'learn-green-spaces'],
  );
});

test('learn progress: broken, hostile or wrong-shaped storage falls back safely', () => {
  for (const raw of [null, '', '{nope', 'null', '[]', '42', '"x"']) {
    assert.deepEqual(parseLearnProgress(raw), createDefaultLearnProgress(), String(raw));
  }
  const p = parseLearnProgress(
    JSON.stringify({ active: '<script>', read: ['learn-energy', 'learn-water', 'learn-water', 7, null, 'zzz'] }),
  );
  assert.equal(p.active, 'learn-consumption');
  assert.deepEqual(p.read, ['learn-water', 'learn-energy']); // whitelisted, deduped, official order
});

test('learn progress: opening a topic never marks it read; mark/unmark only via setTopicRead', () => {
  let p = createDefaultLearnProgress();
  p = setActiveTopic(p, 'learn-water');
  assert.equal(p.active, 'learn-water');
  assert.deepEqual(p.read, []);
  assert.equal(setActiveTopic(p, 'bogus'), p);
  p = setTopicRead(p, 'learn-water', true);
  p = setTopicRead(p, 'learn-water', true);
  assert.deepEqual(p.read, ['learn-water']);
  assert.equal(setTopicRead(p, 'bogus', true), p);
  p = setTopicRead(p, 'learn-water', false);
  assert.deepEqual(p.read, []);
});

test('learn progress: storage round-trip stores only active + read ids; failures are reported', () => {
  const mem = new MemoryStorage();
  const saved = setTopicRead(setActiveTopic(createDefaultLearnProgress(), 'learn-waste'), 'learn-energy', true);
  assert.equal(saveLearnProgress(saved, mem), true);
  assert.deepEqual(Object.keys(JSON.parse(mem.data.get(LEARN_PROGRESS_KEY)!)).sort(), ['active', 'read']);
  assert.deepEqual(loadLearnProgress(mem), saved);
  mem.failWrites = true;
  assert.equal(saveLearnProgress(saved, mem), false);
  assert.equal(saveLearnProgress(saved, undefined), false);
  assert.deepEqual(loadLearnProgress(undefined), createDefaultLearnProgress());
  assert.notEqual(LEARN_PROGRESS_KEY, QUEST_BOARD_STORAGE_KEY);
});

test('tab keyboard model: arrows wrap, Home/End jump, other keys ignored', () => {
  assert.equal(tabKeyTarget('ArrowRight', 4, 5), 0);
  assert.equal(tabKeyTarget('ArrowLeft', 0, 5), 4);
  assert.equal(tabKeyTarget('ArrowRight', 1, 5), 2);
  assert.equal(tabKeyTarget('Home', 3, 5), 0);
  assert.equal(tabKeyTarget('End', 1, 5), 4);
  assert.equal(tabKeyTarget('Enter', 1, 5), null);
  assert.equal(tabKeyTarget('a', 1, 5), null);
  assert.equal(stepTopicIndex(4, 1, 5), 0);
  assert.equal(stepTopicIndex(0, -1, 5), 4);
});

test('fact figures: emphasis keeps the exact original sentence', () => {
  for (const fact of LEARN_FACTS) {
    for (const locale of ['vi', 'en'] as const) {
      const parts = splitFactFigures(fact[locale]);
      assert.equal(parts.map((p) => p.text).join(''), fact[locale], `${fact.id} ${locale}`);
    }
  }
  const parts = splitFactFigures('Năm 2024, 2,1 tỷ người (1/4 dân số) và chỉ 33% hoặc 41,3 kg.');
  assert.deepEqual(parts.filter((p) => p.figure).map((p) => p.text), ['2,1 tỷ', '33%', '41,3 kg']);
});

test('green learn copy: VI and EN define the same keys and hero text', () => {
  const keys = (o: object): string[] => Object.keys(o).sort();
  for (const section of Object.keys(LEARN_COPY.vi) as (keyof typeof LEARN_COPY.vi)[]) {
    assert.deepEqual(keys(LEARN_COPY.vi[section]), keys(LEARN_COPY.en[section]), String(section));
  }
  assert.equal(LEARN_COPY.vi.hero.title, 'Green Learn');
  assert.equal(LEARN_COPY.vi.hero.subtitle, 'Hiểu điều xanh, sống xanh hơn.');
  assert.equal(LEARN_COPY.en.hero.subtitle, 'Learn green, live greener.');
  assert.deepEqual(
    Object.keys(LEARN_COPY.vi.panel.illustrationAlt).sort(),
    [...LEARN_TOPIC_IDS].sort(),
  );
  assert.equal(GREEN_LEARN_TOPICS.length, 5);
});

test('record Q-05: updates only Q-05, keeps note/started/other entries, never writes twice', () => {
  const mem = new MemoryStorage();
  let board = setChallengeNote(createEmptyBoard(), 'Q-05', 'ghi chú', '2026-01-01T00:00:00.000Z');
  board = setChallengeStarted(board, 'Q-05', true, '2026-01-01T00:00:00.000Z');
  board = { ...board, 'Q-01': { done: true, note: 'xong', updatedAtIso: '2026-01-02T00:00:00.000Z' } };
  assert.equal(trySaveBoard(board, mem), true);

  const first = recordChallengeDone('Q-05', NOW, mem);
  assert.equal(first.status, 'recorded');
  const stored = loadBoard(mem);
  assert.equal(stored['Q-05'].done, true);
  assert.equal(stored['Q-05'].note, 'ghi chú');
  assert.equal(stored['Q-05'].started, true);
  assert.equal(stored['Q-05'].updatedAtIso, NOW);
  assert.equal(stored['Q-01'].done, true);
  assert.equal(stored['Q-01'].note, 'xong');
  assert.equal(Object.keys(stored).length, 2);

  const before = mem.data.get(QUEST_BOARD_STORAGE_KEY);
  const second = recordChallengeDone('Q-05', '2027-01-01T00:00:00.000Z', mem);
  assert.equal(second.status, 'already');
  assert.equal(mem.data.get(QUEST_BOARD_STORAGE_KEY), before);
});

test('record Q-05: reads the latest saved board at write time (no stale overwrite)', () => {
  const mem = new MemoryStorage();
  const a = recordChallengeDone('Q-02', NOW, mem); // something saved by another tab
  assert.equal(a.status, 'recorded');
  const b = recordChallengeDone('Q-05', NOW, mem);
  assert.equal(b.status, 'recorded');
  const stored = loadBoard(mem);
  assert.equal(stored['Q-02'].done, true);
  assert.equal(stored['Q-05'].done, true);
});

test('record Q-05: storage failure or unknown id is reported, never claimed', () => {
  const mem = new MemoryStorage();
  mem.failWrites = true;
  assert.equal(recordChallengeDone('Q-05', NOW, mem).status, 'failed');
  assert.equal(mem.data.size, 0);
  assert.equal(recordChallengeDone('Q-05', NOW, undefined).status, 'failed');
  mem.failWrites = false;
  assert.equal(recordChallengeDone('Q-99', NOW, mem).status, 'failed');
  assert.equal(mem.data.size, 0);
});

test('certificate: 11/12 + Q-05 recorded unlocks it; removing Q-05 locks it again', () => {
  const mem = new MemoryStorage();
  const ids = QUEST_CHALLENGES.map((c) => c.id);
  for (const id of ids.filter((i) => i !== 'Q-05')) assert.equal(recordChallengeDone(id, NOW, mem).status, 'recorded');
  assert.equal(getCertificateEligibility(loadBoard(mem), ids).eligible, false);
  assert.equal(recordChallengeDone('Q-05', NOW, mem).status, 'recorded');
  assert.equal(getCertificateEligibility(loadBoard(mem), ids).eligible, true);
  const undone = { ...loadBoard(mem), 'Q-05': { ...loadBoard(mem)['Q-05'], done: false } };
  assert.equal(getCertificateEligibility(undone, ids).eligible, false);
});

test('Q-05 links straight to the quiz anchor; Q-11 stays on /learn', () => {
  const q05 = QUEST_CHALLENGES.find((c) => c.id === 'Q-05');
  const q11 = QUEST_CHALLENGES.find((c) => c.id === 'Q-11');
  assert.equal(q05?.cta?.to, '/learn#quiz');
  assert.equal(q11?.cta?.to, '/learn');
});
