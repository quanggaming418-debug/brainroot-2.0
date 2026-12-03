import { GREEN_LEARN_TOPICS } from '../../data/learn';

/**
 * Green Learn reading progress — local only (no login, no server, no personal data).
 * Stores only the topic the visitor was reading and the topics they chose to mark as read;
 * never any learning content. Quest progress lives under its own key and is never touched here.
 */
export const LEARN_PROGRESS_KEY = 'brainroot.learnProgress.v1';

/** Whitelist: stored ids that are not one of the five official topics are dropped. */
export const LEARN_TOPIC_IDS: readonly string[] = GREEN_LEARN_TOPICS.map((t) => t.id);

export interface LearnProgress {
  readonly active: string;
  /** Unique topic ids, in official topic order. */
  readonly read: readonly string[];
}

export function createDefaultLearnProgress(): LearnProgress {
  return { active: LEARN_TOPIC_IDS[0], read: [] };
}

function normaliseRead(ids: Iterable<string>): string[] {
  const set = new Set(ids);
  return LEARN_TOPIC_IDS.filter((id) => set.has(id));
}

/** Parse untrusted text from storage. Never throws; bad input falls back to the defaults. */
export function parseLearnProgress(raw: string | null | undefined): LearnProgress {
  const fallback = createDefaultLearnProgress();
  if (!raw) return fallback;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return fallback;
    const record = parsed as { active?: unknown; read?: unknown };
    const active =
      typeof record.active === 'string' && LEARN_TOPIC_IDS.includes(record.active)
        ? record.active
        : fallback.active;
    const read = Array.isArray(record.read)
      ? normaliseRead(record.read.filter((v): v is string => typeof v === 'string'))
      : [];
    return { active, read };
  } catch {
    return fallback;
  }
}

export function loadLearnProgress(storage?: Pick<Storage, 'getItem'>): LearnProgress {
  if (!storage) return createDefaultLearnProgress();
  try {
    return parseLearnProgress(storage.getItem(LEARN_PROGRESS_KEY));
  } catch {
    return createDefaultLearnProgress();
  }
}

/** Returns false when storage is unavailable or full so the UI can say progress was not saved. */
export function saveLearnProgress(
  progress: LearnProgress,
  storage?: Pick<Storage, 'setItem'>,
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(LEARN_PROGRESS_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function setActiveTopic(progress: LearnProgress, id: string): LearnProgress {
  if (!LEARN_TOPIC_IDS.includes(id) || id === progress.active) return progress;
  return { ...progress, active: id };
}

export function isTopicRead(progress: LearnProgress, id: string): boolean {
  return progress.read.includes(id);
}

/** Mark / unmark one topic as read. Opening a topic never calls this. */
export function setTopicRead(progress: LearnProgress, id: string, read: boolean): LearnProgress {
  if (!LEARN_TOPIC_IDS.includes(id)) return progress;
  const next = new Set(progress.read);
  if (read) next.add(id);
  else next.delete(id);
  return { ...progress, read: normaliseRead(next) };
}

/** Index of the next/previous topic with wrap-around. */
export function stepTopicIndex(index: number, delta: 1 | -1, total: number = LEARN_TOPIC_IDS.length): number {
  return (index + delta + total) % total;
}

/** Target index for ArrowLeft/ArrowRight/Home/End on the topic tabs; null for any other key. */
export function tabKeyTarget(key: string, index: number, total: number = LEARN_TOPIC_IDS.length): number | null {
  switch (key) {
    case 'ArrowRight':
      return stepTopicIndex(index, 1, total);
    case 'ArrowLeft':
      return stepTopicIndex(index, -1, total);
    case 'Home':
      return 0;
    case 'End':
      return total - 1;
    default:
      return null;
  }
}
