import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { QUEST_BADGES, QUEST_CHALLENGES, type QuestTheme } from '../data/quests';
import { QUEST_ASSETS, QUEST_PRESENTATION } from '../data/questPresentation';
import { QuestDetailDialog, type QuestCelebration } from '../features/quest/QuestDetailDialog';
import { CERT_COPY } from '../features/quest/certificate/certificateCopy';
import { getCertificateEligibility } from '../features/quest/certificate/certificatePolicy';
import { GreenExplorerReward } from '../features/quest/certificate/GreenExplorerReward';
import {
  countDone,
  earnedBadges,
  QUEST_BOARD_STORAGE_KEY,
  loadBoard,
  nextBadge,
  questStatus,
  saveBoard,
  setChallengeDone,
  setChallengeNote,
  setChallengeStarted,
  type QuestBoardProgress,
} from '../features/quest/questBoard';
import { QUEST_COPY } from '../features/quest/questCopy';
import { useI18n } from '../i18n/I18nContext';
import { getBreadcrumbsUiCopy } from '../i18n/siteCopy';
import '../styles/green-quest.css';

const CertificateDialog = lazy(() => import('../features/quest/certificate/GreenExplorerCertificateDialog'));

const QUEST_IDS = QUEST_CHALLENGES.map((c) => c.id);

const THEMES: readonly ('all' | QuestTheme)[] = ['all', 'Play', 'Quest', 'Learn', 'Connect'];

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" className="gq-badge__lock">
      <path
        d="M7 10V8a5 5 0 0110 0v2M6 10h12a1 1 0 011 1v8a1 1 0 01-1 1H6a1 1 0 01-1-1v-8a1 1 0 011-1z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <path d="M5 12.5l4.2 4.2L19 7" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export function GreenQuestPage() {
  const { locale } = useI18n();
  const copy = QUEST_COPY[locale];
  const crumbs = getBreadcrumbsUiCopy(locale);

  const [board, setBoard] = useState<QuestBoardProgress>(() =>
    loadBoard(typeof window !== 'undefined' ? window.localStorage : undefined),
  );
  const [theme, setTheme] = useState<'all' | QuestTheme>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<QuestCelebration | null>(null);
  const [announce, setAnnounce] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [certOpen, setCertOpen] = useState(false);
  const [certStale, setCertStale] = useState(false);

  // Latest board, updated synchronously with every change so async work never reads a stale closure.
  const boardRef = useRef(board);
  const commit = useCallback((update: (prev: QuestBoardProgress) => QuestBoardProgress) => {
    const next = update(boardRef.current);
    boardRef.current = next;
    setBoard(next);
    return next;
  }, []);

  useEffect(() => {
    saveBoard(board, typeof window !== 'undefined' ? window.localStorage : undefined);
  }, [board]);

  // Another tab (e.g. the Green Learn quiz recording Q-05) changed the board: adopt it so this page
  // never writes its older copy back over that change.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== QUEST_BOARD_STORAGE_KEY) return;
      commit(() => loadBoard(window.localStorage));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [commit]);

  const eligibility = getCertificateEligibility(board, QUEST_IDS);
  const getEligible = useCallback(() => getCertificateEligibility(boardRef.current, QUEST_IDS).eligible, []);
  const certCopy = CERT_COPY[locale];

  const doneCount = countDone(board);
  const total = QUEST_CHALLENGES.length;
  const earned = earnedBadges(board);
  const upcoming = nextBadge(board);
  const visible = QUEST_CHALLENGES.filter((c) => theme === 'all' || c.theme === theme);
  const openChallenge = QUEST_CHALLENGES.find((c) => c.id === openId) ?? null;
  const hasProgress = Object.keys(board).length > 0;

  const nowIso = () => new Date().toISOString();

  const closeDialog = useCallback(() => {
    setOpenId(null);
    setCelebration(null);
  }, []);

  const handleStart = (id: string, started: boolean) => {
    commit((prev) => setChallengeStarted(prev, id, started, nowIso()));
    setAnnounce(started ? copy.announceStart(id) : copy.announceStop(id));
  };

  const handleDone = (id: string, done: boolean) => {
    const current = boardRef.current;
    if (done === (current[id]?.done === true)) return; // never count a click twice
    const before = earnedBadges(current);
    const next = commit((prev) => setChallengeDone(prev, id, done, nowIso()));
    const count = countDone(next);
    if (done) {
      const gained = earnedBadges(next).filter((b) => !before.some((e) => e.id === b.id));
      const unlocked = gained.length > 0 ? gained[gained.length - 1] : null;
      setCelebration({ id, count, unlocked });
      setAnnounce(
        copy.announceDone(id, count, total) + (unlocked ? copy.announceBadge(unlocked.name[locale]) : ''),
      );
    } else {
      setCelebration(null);
      setAnnounce(copy.announceUndo(id, count, total));
    }
  };

  const openCertificate = () => {
    if (!getEligible()) return;
    setCertStale(false);
    setOpenId(null); // never two dialogs at once: close the challenge dialog / celebration first
    setCelebration(null);
    setCertOpen(true);
  };
  const closeCertificate = useCallback(() => setCertOpen(false), []);

  // Undo / reset (or any change) that drops below 12/12 locks the certificate immediately.
  useEffect(() => {
    if (certOpen && !eligibility.eligible) {
      setCertOpen(false);
      setAnnounce(certCopy.announceLocked);
    }
  }, [certOpen, eligibility.eligible, certCopy.announceLocked]);

  // Another tab changed the Quest board while the certificate dialog is open: lock export, ask for a reload.
  useEffect(() => {
    if (!certOpen) return;
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === QUEST_BOARD_STORAGE_KEY) setCertStale(true);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [certOpen]);

  const handleReset = () => {
    commit(() => ({}));
    setConfirmReset(false);
    closeDialog();
    setAnnounce(copy.announceReset);
  };

  return (
    <div className="gq-page">
      <section className="gq-hero" aria-labelledby="quest-page-title">
        <img
          className="gq-hero__bg"
          src={QUEST_ASSETS.hero}
          alt=""
          aria-hidden="true"
          width={1672}
          height={941}
          fetchPriority="high"
        />
        <span className="gq-hero__scrim" aria-hidden="true" />
        <div className="gq-hero__crumbs">
          <Breadcrumbs items={[{ label: crumbs.homeLabel, to: '/' }, { label: 'Green Quest' }]} />
        </div>

        <div className="gq-hero__decor" aria-hidden="true">
          <img className="gq-hero__leaf gq-hero__leaf--large" src={QUEST_ASSETS.leafLarge} alt="" width={61} height={48} />
          <img className="gq-hero__leaf gq-hero__leaf--small" src={QUEST_ASSETS.leafSmall} alt="" width={48} height={25} />
          <img className="gq-hero__mascot gq-hero__mascot--brainie" src={QUEST_ASSETS.mascots.brainieGreeting} alt="" />
          <img className="gq-hero__mascot gq-hero__mascot--rootie" src={QUEST_ASSETS.mascots.rootiePointing} alt="" />
        </div>

        <div className="gq-hero__copy">
          <h1 className="gq-hero__title" id="quest-page-title">
            {copy.title}
          </h1>
          <p className="gq-hero__subtitle">{copy.subtitle}</p>
        </div>
      </section>

      <div className="gq-body">
        <section className="gq-journey" aria-label={copy.journeyAria} data-testid="quest-summary">
          <div className="gq-journey__progress">
            <p className="gq-journey__eyebrow" id="gq-journey-heading" tabIndex={-1}>
              {copy.journeyEyebrow}
            </p>
            <p className="gq-journey__count" aria-hidden="true">
              <strong>{doneCount}</strong> / {total}
            </p>
            <div
              className="gq-journey__bar"
              role="progressbar"
              aria-label={copy.progressAria(doneCount, total)}
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={doneCount}
              aria-valuetext={copy.progressAria(doneCount, total)}
            >
              <span className="gq-journey__fill" style={{ width: `${(doneCount / total) * 100}%` }} />
            </div>
            <p className="gq-journey__next">
              {upcoming
                ? copy.nextBadge(upcoming.name[locale], upcoming.threshold - doneCount)
                : copy.allBadges}
            </p>
          </div>

          <ul className="gq-badges" aria-label={copy.badgesAria}>
            {QUEST_BADGES.map((badge) => {
              const got = earned.some((b) => b.id === badge.id);
              return (
                <li
                  key={badge.id}
                  className={`gq-badge${got ? ' is-earned' : ' is-locked'}`}
                  data-testid={`quest-badge-${badge.id}`}
                >
                  <img
                    className="gq-badge__img"
                    src={QUEST_ASSETS.badges[badge.id]}
                    alt=""
                    width={118}
                    height={118}
                  />
                  <strong className="gq-badge__name">{badge.name[locale]}</strong>
                  <span className="gq-badge__state">
                    {got ? (
                      <>
                        <CheckIcon /> {copy.badgeEarned}
                      </>
                    ) : (
                      <>
                        <LockIcon /> {copy.badgeLocked(badge.threshold)}
                      </>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>

          <GreenExplorerReward
            locale={locale}
            eligible={eligibility.eligible}
            remaining={eligibility.remaining}
            onOpen={openCertificate}
          />
        </section>

        <div className="gq-toolbar">
          <div>
            <h2 className="gq-toolbar__title">{copy.sectionTitle}</h2>
            <p className="gq-toolbar__sub">{copy.sectionSub}</p>
          </div>
          <div className="gq-filter" role="group" aria-label={copy.filterAria}>
            {THEMES.map((t) => {
              const n = t === 'all' ? total : QUEST_CHALLENGES.filter((c) => c.theme === t).length;
              return (
                <button
                  key={t}
                  type="button"
                  className={`gq-chip${theme === t ? ' is-active' : ''}`}
                  aria-pressed={theme === t}
                  data-testid={`quest-filter-${t}`}
                  onClick={() => setTheme(t)}
                >
                  {t === 'all' ? copy.themeAll : copy.themeNames[t]}
                  <span className="gq-chip__n" aria-hidden="true">
                    {n}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <ul className="gq-grid">
          {visible.map((c) => {
            const status = questStatus(board[c.id]);
            const presentation = QUEST_PRESENTATION[c.id];
            const ctaLabel =
              status === 'completed' ? copy.ctaDone : status === 'in_progress' ? copy.ctaContinue : copy.ctaView;
            return (
              <li
                key={c.id}
                className={`gq-card${status === 'completed' ? ' is-done' : ''}${status === 'in_progress' ? ' is-started' : ''}`}
                data-testid={`quest-item-${c.id}`}
                data-status={status}
              >
                <div className="gq-card__art">
                  <img src={presentation.art} alt="" loading="lazy" width={724} height={543} />
                  {status !== 'not_started' ? (
                    <span className="gq-card__status">
                      {status === 'completed' ? <CheckIcon /> : <span className="gq-card__dot" aria-hidden="true" />}
                      {status === 'completed' ? copy.statusDone : copy.statusStarted}
                    </span>
                  ) : null}
                </div>
                <div className="gq-card__body">
                  <p className="gq-card__meta">
                    <span>
                      {copy.themeNames[c.theme]} · {c.id}
                    </span>
                    <span>{c.time[locale]}</span>
                  </p>
                  <h3 className="gq-card__title" lang={locale}>
                    {presentation.shortTitle[locale]}
                  </h3>
                  <p className="gq-card__desc" lang={locale}>
                    {c.title[locale]}
                  </p>
                  <button
                    type="button"
                    className="gq-card__cta"
                    aria-haspopup="dialog"
                    aria-label={copy.cardOpenAria(c.id, presentation.shortTitle[locale])}
                    onClick={() => setOpenId(c.id)}
                  >
                    {status === 'completed' ? <CheckIcon /> : null}
                    {ctaLabel}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        <p className="gq-showing" role="status" aria-live="polite">
          {copy.showing(visible.length)}
        </p>
        <p className="gq-live" role="status" aria-live="polite">
          {announce}
        </p>

        <div className="gq-notes">
          {hasProgress ? (
            confirmReset ? (
              <div className="gq-notes__confirm" role="alert">
                <p>{copy.resetAsk}</p>
                <div>
                  <button type="button" className="gq-btn gq-btn--danger" onClick={handleReset}>
                    {copy.resetYes}
                  </button>
                  <button type="button" className="gq-btn gq-btn--ghost" onClick={() => setConfirmReset(false)}>
                    {copy.resetNo}
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" className="gq-btn gq-btn--ghost" onClick={() => setConfirmReset(true)}>
                {copy.reset}
              </button>
            )
          ) : null}
        </div>

      </div>

      {openChallenge ? (
        <QuestDetailDialog
          challenge={openChallenge}
          entry={board[openChallenge.id]}
          locale={locale}
          copy={copy}
          total={total}
          doneCount={doneCount}
          celebration={celebration}
          onClose={closeDialog}
          onStart={(started) => handleStart(openChallenge.id, started)}
          onDone={(done) => handleDone(openChallenge.id, done)}
          certificateReady={eligibility.eligible}
          onOpenCertificate={openCertificate}
          onNote={(note) => commit((prev) => setChallengeNote(prev, openChallenge.id, note, nowIso()))}
        />
      ) : null}

      {certOpen ? (
        <Suspense fallback={null}>
          <CertificateDialog
            locale={locale}
            eligible={eligibility.eligible}
            getEligible={getEligible}
            stale={certStale}
            onClose={closeCertificate}
            restoreFocusId="gq-cert-cta"
          />
        </Suspense>
      ) : null}
    </div>
  );
}
