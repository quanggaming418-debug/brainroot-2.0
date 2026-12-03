import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { QUEST_BADGES, type QuestBadge, type QuestChallenge } from '../../data/quests';
import { QUEST_ASSETS, QUEST_PRESENTATION } from '../../data/questPresentation';
import type { Locale } from '../../i18n/I18nContext';
import { useModalFocus } from '../truthOrDare/useModalFocus';
import { QUEST_NOTE_MAX, questStatus, type QuestBoardEntry } from './questBoard';
import type { QuestCopy } from './questCopy';

export interface QuestCelebration {
  readonly id: string;
  readonly count: number;
  /** Set only when this completion crossed a badge threshold (3 / 6 / 12). */
  readonly unlocked: QuestBadge | null;
}

interface QuestDetailDialogProps {
  readonly challenge: QuestChallenge;
  readonly entry: QuestBoardEntry | undefined;
  readonly locale: Locale;
  readonly copy: QuestCopy;
  readonly total: number;
  readonly doneCount: number;
  readonly celebration: QuestCelebration | null;
  readonly certificateReady: boolean;
  readonly onOpenCertificate: () => void;
  readonly onClose: () => void;
  readonly onStart: (started: boolean) => void;
  readonly onDone: (done: boolean) => void;
  readonly onNote: (note: string) => void;
}

export function QuestDetailDialog({
  challenge,
  entry,
  locale,
  copy,
  total,
  doneCount,
  celebration,
  certificateReady,
  onOpenCertificate,
  onClose,
  onStart,
  onDone,
  onNote,
}: QuestDetailDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalFocus(true, dialogRef);

  // Initial focus on the dialog itself (announces its accessible name), Esc closes, background does not scroll.
  useEffect(() => {
    dialogRef.current?.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const presentation = QUEST_PRESENTATION[challenge.id];
  const status = questStatus(entry);
  const note = entry?.note ?? '';
  const titleId = `quest-dialog-title-${challenge.id}`;
  const showCelebration = celebration?.id === challenge.id && status === 'completed';
  const nextBadgeAfter = QUEST_BADGES.find((b) => doneCount < b.threshold) ?? null;

  return (
    <div
      className="gq-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="gq-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        ref={dialogRef}
        data-testid={`quest-dialog-${challenge.id}`}
      >
        <button type="button" className="gq-modal__close" aria-label={copy.close} onClick={onClose}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          </svg>
        </button>

        <div className="gq-modal__art">
          <img className="gq-modal__art-blur" src={presentation.art} alt="" aria-hidden="true" />
          <img className="gq-modal__art-img" src={presentation.art} alt="" />
        </div>

        <div className="gq-modal__body">
          <p className="gq-modal__meta">
            <span>
              {copy.themeNames[challenge.theme]} · {challenge.id}
            </span>
            <span>
              {copy.time}: {challenge.time[locale]}
            </span>
          </p>
          <h2 className="gq-modal__title" id={titleId} lang={locale}>
            {presentation.shortTitle[locale]}
          </h2>
          <p className="gq-modal__full" lang={locale}>
            {challenge.title[locale]}
          </p>

          {showCelebration && celebration ? (
            <div className="gq-celebrate" data-testid="quest-celebration">
              <span className="gq-celebrate__leaf gq-celebrate__leaf--a" aria-hidden="true">
                <img src={QUEST_ASSETS.leafLarge} alt="" width={61} height={48} />
              </span>
              <span className="gq-celebrate__leaf gq-celebrate__leaf--b" aria-hidden="true">
                <img src={QUEST_ASSETS.leafSmall} alt="" width={48} height={25} />
              </span>
              <div className="gq-celebrate__stage">
                <img className="gq-celebrate__mascot" src={QUEST_ASSETS.mascots.brainieExcited} alt="" aria-hidden="true" />
                {celebration.unlocked ? (
                  <img
                    className="gq-celebrate__badge"
                    src={QUEST_ASSETS.badges[celebration.unlocked.id]}
                    alt=""
                    width={118}
                    height={118}
                  />
                ) : null}
                <img className="gq-celebrate__mascot" src={QUEST_ASSETS.mascots.rootieExcited} alt="" aria-hidden="true" />
              </div>
              <p className="gq-celebrate__title">{copy.celebrateTitle}</p>
              <p className="gq-celebrate__count">{copy.celebrateCount(celebration.count, total)}</p>
              <p className="gq-celebrate__note">
                {celebration.unlocked
                  ? copy.celebrateUnlocked(celebration.unlocked.name[locale])
                  : nextBadgeAfter
                    ? copy.celebrateNext(nextBadgeAfter.name[locale], nextBadgeAfter.threshold - doneCount)
                    : ''}
              </p>
              {certificateReady ? (
                <button
                  type="button"
                  className="gq-btn gq-btn--primary gq-celebrate__cert"
                  data-testid="quest-celebration-certificate"
                  onClick={onOpenCertificate}
                >
                  {copy.certificateCta}
                </button>
              ) : null}
            </div>
          ) : status === 'completed' ? (
            <p className="gq-modal__doneinfo">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M5 12.5l4.2 4.2L19 7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </svg>
              {copy.doneInfo}
            </p>
          ) : null}

          <h3 className="gq-modal__heading">{copy.stepsHeading}</h3>
          <ul className="gq-modal__steps" lang={locale}>
            {presentation.steps[locale].map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>

          {challenge.cta ? (
            <Link className="gq-modal__link" to={challenge.cta.to}>
              {challenge.cta.label[locale]} →
            </Link>
          ) : null}

          <label className="gq-modal__label" htmlFor={`quest-note-${challenge.id}`}>
            {copy.noteLabel}
          </label>
          <textarea
            id={`quest-note-${challenge.id}`}
            className="gq-modal__note"
            rows={3}
            maxLength={QUEST_NOTE_MAX}
            placeholder={copy.notePlaceholder}
            value={note}
            onChange={(event) => onNote(event.target.value)}
          />
          <p className="gq-modal__hint">
            <span>{copy.noteHint}</span>
            <span aria-hidden="true">
              {note.length}/{QUEST_NOTE_MAX}
            </span>
          </p>

          <div className="gq-modal__actions">
            {status === 'completed' ? (
              <>
                <button
                  type="button"
                  className="gq-btn gq-btn--ghost"
                  data-testid={`quest-toggle-${challenge.id}`}
                  aria-pressed="true"
                  onClick={() => onDone(false)}
                >
                  {copy.undo}
                </button>
                <button type="button" className="gq-btn gq-btn--primary" onClick={onClose}>
                  {copy.back}
                </button>
              </>
            ) : (
              <>
                {status === 'in_progress' ? (
                  <button type="button" className="gq-btn gq-btn--ghost" onClick={() => onStart(false)}>
                    {copy.stopStart}
                  </button>
                ) : (
                  <button type="button" className="gq-btn gq-btn--primary" onClick={() => onStart(true)}>
                    {copy.start}
                  </button>
                )}
                <button
                  type="button"
                  className={`gq-btn ${status === 'in_progress' ? 'gq-btn--primary' : 'gq-btn--ghost'}`}
                  data-testid={`quest-toggle-${challenge.id}`}
                  aria-pressed="false"
                  onClick={() => onDone(true)}
                >
                  {copy.markDone}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
