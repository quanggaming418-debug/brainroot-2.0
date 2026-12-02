import { QUEST_BADGES, QUEST_CHALLENGES, type QuestBadge } from '../../data/quests';

/**
 * Local-only progress for the 12-challenge board (no login, no server, no personal data).
 * A challenge is done (with an optional private note), in progress, or not started.
 * `started` is an optional, backward-compatible field: boards saved before it existed stay valid,
 * and `done: true` always wins over `started`.
 */
export interface QuestBoardEntry {
  readonly done: boolean;
  readonly note: string;
  readonly updatedAtIso: string | null;
  readonly started?: boolean;
}

export type QuestBoardProgress = Readonly<Record<string, QuestBoardEntry>>;

export type QuestStatus = 'not_started' | 'in_progress' | 'completed';

export const QUEST_BOARD_STORAGE_KEY = 'brainroot.questBoard.v1';
export const QUEST_NOTE_MAX = 280;

export function createEmptyBoard(): QuestBoardProgress {
  return {};
}

/** `started` is only written when true so older boards round-trip unchanged. */
function makeEntry(
  done: boolean,
  note: string,
  updatedAtIso: string | null,
  started: boolean | undefined,
): QuestBoardEntry {
  return started === true ? { done, note, updatedAtIso, started } : { done, note, updatedAtIso };
}

export function questStatus(entry: QuestBoardEntry | undefined): QuestStatus {
  if (entry?.done === true) return 'completed';
  if (entry?.started === true) return 'in_progress';
  return 'not_started';
}

export function setChallengeDone(
  board: QuestBoardProgress,
  id: string,
  done: boolean,
  nowIso: string,
): QuestBoardProgress {
  if (!QUEST_CHALLENGES.some((c) => c.id === id)) return board;
  const prev = board[id];
  return { ...board, [id]: makeEntry(done, prev?.note ?? '', nowIso, prev?.started) };
}

export function setChallengeStarted(
  board: QuestBoardProgress,
  id: string,
  started: boolean,
  nowIso: string,
): QuestBoardProgress {
  if (!QUEST_CHALLENGES.some((c) => c.id === id)) return board;
  const prev = board[id];
  return { ...board, [id]: makeEntry(prev?.done ?? false, prev?.note ?? '', nowIso, started) };
}

export function setChallengeNote(
  board: QuestBoardProgress,
  id: string,
  note: string,
  nowIso: string,
): QuestBoardProgress {
  if (!QUEST_CHALLENGES.some((c) => c.id === id)) return board;
  const prev = board[id];
  return {
    ...board,
    [id]: makeEntry(prev?.done ?? false, note.slice(0, QUEST_NOTE_MAX), nowIso, prev?.started),
  };
}

export function countDone(board: QuestBoardProgress): number {
  return QUEST_CHALLENGES.filter((c) => board[c.id]?.done).length;
}

export function earnedBadges(board: QuestBoardProgress): readonly QuestBadge[] {
  const done = countDone(board);
  return QUEST_BADGES.filter((b) => done >= b.threshold);
}

export function nextBadge(board: QuestBoardProgress): QuestBadge | null {
  const done = countDone(board);
  return QUEST_BADGES.find((b) => done < b.threshold) ?? null;
}

export function loadBoard(storage?: Pick<Storage, 'getItem'>): QuestBoardProgress {
  if (!storage) return createEmptyBoard();
  try {
    const raw = storage.getItem(QUEST_BOARD_STORAGE_KEY);
    if (!raw) return createEmptyBoard();
    const parsed = JSON.parse(raw) as Record<string, Partial<QuestBoardEntry>> | null;
    const clean: Record<string, QuestBoardEntry> = {};
    for (const c of QUEST_CHALLENGES) {
      const e = parsed?.[c.id];
      if (!e || typeof e !== 'object') continue;
      clean[c.id] = makeEntry(
        e.done === true,
        typeof e.note === 'string' ? e.note.slice(0, QUEST_NOTE_MAX) : '',
        typeof e.updatedAtIso === 'string' ? e.updatedAtIso : null,
        e.started === true,
      );
    }
    return clean;
  } catch {
    return createEmptyBoard();
  }
}

export type RecordDoneStatus = 'recorded' | 'already' | 'failed';

/**
 * Persist a board and report whether it really reached storage (read-back check).
 * `saveBoard` stays silent on failure for the Quest page; callers that must not claim
 * success when nothing was saved (e.g. Green Learn recording Q-05) use this instead.
 */
export function trySaveBoard(
  board: QuestBoardProgress,
  storage?: Pick<Storage, 'getItem' | 'setItem'>,
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(QUEST_BOARD_STORAGE_KEY, JSON.stringify(board));
    return storage.getItem(QUEST_BOARD_STORAGE_KEY) === JSON.stringify(board);
  } catch {
    return false;
  }
}

/**
 * Mark one challenge done from outside the Quest page. Always re-reads the latest saved board,
 * keeps every other entry plus this entry's note/started, and never writes twice for the same id.
 */
export function recordChallengeDone(
  id: string,
  nowIso: string,
  storage?: Pick<Storage, 'getItem' | 'setItem'>,
): { readonly status: RecordDoneStatus; readonly board: QuestBoardProgress } {
  const latest = loadBoard(storage);
  if (latest[id]?.done === true) return { status: 'already', board: latest };
  if (!QUEST_CHALLENGES.some((c) => c.id === id)) return { status: 'failed', board: latest };
  const next = setChallengeDone(latest, id, true, nowIso);
  return trySaveBoard(next, storage)
    ? { status: 'recorded', board: next }
    : { status: 'failed', board: latest };
}

export function saveBoard(
  board: QuestBoardProgress,
  storage?: Pick<Storage, 'setItem' | 'removeItem'>,
): void {
  if (!storage) return;
  try {
    if (Object.keys(board).length === 0) {
      storage.removeItem(QUEST_BOARD_STORAGE_KEY);
      return;
    }
    storage.setItem(QUEST_BOARD_STORAGE_KEY, JSON.stringify(board));
  } catch {
    // Storage may be unavailable (private mode / quota): progress just stays in memory.
  }
}
