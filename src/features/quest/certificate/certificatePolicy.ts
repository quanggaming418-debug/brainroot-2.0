/**
 * Green Explorer certificate — policy helpers (pure, no storage, no network).
 * The certificate is commemorative and based on self-reported progress; this module is NOT an auth boundary.
 * Callers own the eligibility check and must repeat it after every `await` before a download.
 */
export type CertificateLocale = 'vi' | 'en';

export type CertificateBoard = Readonly<Record<string, { readonly done?: unknown } | undefined>>;

export const EXPECTED_QUEST_IDS: readonly string[] = Object.freeze(
  Array.from({ length: 12 }, (_, i) => `Q-${String(i + 1).padStart(2, '0')}`),
);

export const RECIPIENT_MAX = 80;

export interface CertificateEligibility {
  readonly eligible: boolean;
  readonly done: number;
  readonly remaining: number;
}

/**
 * Only the 12 canonical IDs with `done === true` count. `started`, unknown keys, duplicate IDs,
 * filters and badge counts are ignored. If the canonical ID list changes this fails closed.
 */
export function getCertificateEligibility(
  board: CertificateBoard,
  ids: readonly string[],
): CertificateEligibility {
  const valid =
    ids.length === 12 && new Set(ids).size === 12 && EXPECTED_QUEST_IDS.every((id) => ids.includes(id));
  const done = EXPECTED_QUEST_IDS.filter((id) => board[id]?.done === true).length;
  return { eligible: valid && done === 12, done, remaining: 12 - done };
}

export type RecipientCheck =
  | { readonly ok: true; readonly name: string }
  | { readonly ok: false; readonly reason: 'empty' | 'too_long' | 'invalid' };

/** NFC, trim, collapse spaces; 1–80 code points; needs a letter/digit; rejects control/format/bidi characters. */
export function validateRecipient(raw: string): RecipientCheck {
  if (/[\p{Cc}\p{Cf}]/u.test(raw)) return { ok: false, reason: 'invalid' };
  const name = raw.normalize('NFC').replace(/\s+/gu, ' ').trim();
  if (!name) return { ok: false, reason: 'empty' };
  if (Array.from(name).length > RECIPIENT_MAX) return { ok: false, reason: 'too_long' };
  if (!/[\p{L}\p{N}]/u.test(name)) return { ok: false, reason: 'invalid' };
  return { ok: true, name };
}

/** Returns null on invalid input. Vietnamese diacritics are kept in both languages. */
export function normalizeRecipient(raw: string): string | null {
  const check = validateRecipient(raw);
  return check.ok ? check.name : null;
}

/** Local calendar date (not a UTC slice). It is the creation date, never a guessed completion date. */
export function localIssueDate(now: Date = new Date()): string {
  if (!Number.isFinite(now.getTime())) throw new Error('Invalid issue date');
  return `${String(now.getFullYear()).padStart(4, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function formatIssueDate(value: string, locale: CertificateLocale): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Invalid issue date');
  const d = new Date(`${value}T00:00:00Z`);
  if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0, 10) !== value) {
    throw new Error('Invalid issue date');
  }
  return new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

/** Fixed filename: the recipient name never appears in file paths. */
export function certificateFilename(locale: CertificateLocale, ext: 'pdf' | 'png'): string {
  return `Brainroot-Green-Explorer-${locale}.${ext}`;
}
