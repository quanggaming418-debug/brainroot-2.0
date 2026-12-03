import { useCallback, useEffect, useState, type MouseEvent } from 'react';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { QUEST_CHALLENGES } from '../data/quests';
import { getCertificateEligibility } from '../features/quest/certificate/certificatePolicy';
import {
  QUEST_BOARD_STORAGE_KEY,
  loadBoard,
  recordChallengeDone,
  type QuestBoardProgress,
} from '../features/quest/questBoard';
import { LearnExplorer } from '../features/learn/LearnExplorer';
import { BookIcon } from '../features/learn/LearnIcons';
import { LearnQuiz, type QuizClaimStatus } from '../features/learn/LearnQuiz';
import { LEARN_ASSETS } from '../features/learn/learnAssets';
import { LEARN_COPY } from '../features/learn/learnCopy';
import {
  LEARN_PROGRESS_KEY,
  setActiveTopic,
  LEARN_TOPIC_IDS,
  loadLearnProgress,
  saveLearnProgress,
  type LearnProgress,
} from '../features/learn/learnProgress';
import { useI18n } from '../i18n/I18nContext';
import { getBreadcrumbsUiCopy, getGreenLearnCopy } from '../i18n/siteCopy';
import '../styles/green-learn.css';

/** The Quest challenge that the Green Learn quiz fulfils (not the quiz-bank question id of the same name). */
const QUIZ_QUEST_ID = 'Q-05';
const QUEST_IDS = QUEST_CHALLENGES.map((c) => c.id);

function getStorage(): Storage | undefined {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined;
  } catch {
    return undefined;
  }
}

export function GreenLearnPage() {
  const { locale } = useI18n();
  const ui = LEARN_COPY[locale];
  const topicCopy = getGreenLearnCopy(locale);
  const crumbs = getBreadcrumbsUiCopy(locale);

  const [progress, setProgress] = useState<LearnProgress>(() => loadLearnProgress(getStorage()));
  const [saveFailed, setSaveFailed] = useState(false);
  const [focusRequest, setFocusRequest] = useState<{ id: string; seq: number } | null>(null);
  const [fromQuiz, setFromQuiz] = useState(false);
  const [board, setBoard] = useState<QuestBoardProgress>(() => loadBoard(getStorage()));

  const changeProgress = useCallback((next: LearnProgress) => {
    setProgress(next);
    setSaveFailed(!saveLearnProgress(next, getStorage()));
  }, []);

  // Another tab changed reading progress or the Quest board: re-read the stored copy.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === LEARN_PROGRESS_KEY) setProgress(loadLearnProgress(getStorage()));
      if (event.key === null || event.key === QUEST_BOARD_STORAGE_KEY) setBoard(loadBoard(getStorage()));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const readCount = progress.read.length;
  const totalTopics = LEARN_TOPIC_IDS.length;
  const questDone = board[QUIZ_QUEST_ID]?.done === true;
  const questComplete = getCertificateEligibility(board, QUEST_IDS).eligible;

  /** Only runs from the claim button: records Q-05 through the shared Quest board helpers. */
  const claimQuiz = (): QuizClaimStatus => {
    const result = recordChallengeDone(QUIZ_QUEST_ID, new Date().toISOString(), getStorage());
    setBoard(result.board);
    return result.status;
  };

  /** Journey cells and quiz review links: switch topic (never marks it read) and bring it into view. */
  const openTopic = (id: string, viaQuiz = false) => {
    changeProgress(setActiveTopic(progress, id));
    setFromQuiz(viaQuiz);
    setFocusRequest((prev) => ({ id, seq: (prev?.seq ?? 0) + 1 }));
  };

  const backToQuiz = () => {
    setFromQuiz(false);
    const quiz = document.getElementById('quiz');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    quiz?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    quiz?.focus({ preventScroll: true });
  };

  const goTo = (id: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    target.focus({ preventScroll: true });
  };

  return (
    <div className="gl-page">
      <section className="gl-hero" aria-labelledby="learn-page-title">
        <img
          className="gl-hero__bg"
          src={LEARN_ASSETS.hero}
          alt=""
          aria-hidden="true"
          width={1672}
          height={342}
          fetchPriority="high"
        />
        <span className="gl-hero__scrim" aria-hidden="true" />
        <div className="gl-hero__crumbs">
          <Breadcrumbs items={[{ label: crumbs.homeLabel, to: '/' }, { label: 'Green Learn' }]} />
        </div>

        <div className="gl-hero__decor" aria-hidden="true">
          <img className="gl-hero__mascot gl-hero__mascot--brainie" src={LEARN_ASSETS.mascots.brainieReading} alt="" width={191} height={173} />
          <img className="gl-hero__mascot gl-hero__mascot--rootie" src={LEARN_ASSETS.mascots.rootieNotepad} alt="" width={130} height={155} />
        </div>

        <div className="gl-hero__copy">
          <h1 className="gl-hero__title" id="learn-page-title">
            {ui.hero.title}
          </h1>
          <p className="gl-hero__subtitle">{ui.hero.subtitle}</p>
          <div className="gl-hero__actions">
            <a className="gl-btn gl-btn--primary" href="#topics" onClick={goTo('topics')} data-testid="learn-cta-topics">
              {ui.hero.ctaTopics} <span aria-hidden="true">↓</span>
            </a>
            <a className="gl-btn gl-btn--light" href="#quiz" onClick={goTo('quiz')} data-testid="learn-cta-quiz">
              {ui.hero.ctaQuiz} <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>
      </section>

      <div className="gl-body">
        <section className="gl-journey" aria-label={ui.journey.aria} data-testid="learn-journey">
          <div className="gl-journey__main">
            <p className="gl-eyebrow">{ui.journey.eyebrow}</p>
            <p className="gl-journey__count">
              <strong data-testid="learn-read-count">{readCount}</strong> / {totalTopics}{' '}
              <span>{ui.journey.unit}</span>
            </p>
            <div
              className="gl-journey__bar"
              role="progressbar"
              aria-label={ui.journey.progressAria(readCount, totalTopics)}
              aria-valuemin={0}
              aria-valuemax={totalTopics}
              aria-valuenow={readCount}
              aria-valuetext={ui.journey.progressAria(readCount, totalTopics)}
            >
              <span className="gl-journey__fill" style={{ width: `${(readCount / totalTopics) * 100}%` }} />
            </div>
          </div>

          <ul className="gl-stamps" aria-label={ui.journey.stampsAria}>
            {topicCopy.topics.map((topic) => {
              const read = progress.read.includes(topic.id);
              const state = read ? ui.journey.stampRead : ui.journey.stampUnread;
              return (
                <li key={topic.id}>
                  <button
                    type="button"
                    className={`gl-stamp${read ? ' is-read' : ''}${topic.id === progress.active ? ' is-current' : ''}`}
                    data-testid={`learn-stamp-${topic.id}`}
                    aria-label={`${topic.topicTitle} — ${state}, ${ui.journey.stampOpen}`}
                    onClick={() => openTopic(topic.id)}
                  >
                    <BookIcon read={read} />
                    <span className="gl-stamp__name">{topic.topicTitle}</span>
                    <span className="gl-stamp__state">{state}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          {readCount === totalTopics ? (
            <div className="gl-journey__done" role="status" data-testid="learn-journey-done">
              <span>{ui.journey.done}</span>
              <a className="gl-btn gl-btn--primary gl-btn--sm" href="#quiz" onClick={goTo('quiz')} data-testid="learn-journey-quiz">
                {ui.journey.doneCta} <span aria-hidden="true">↓</span>
              </a>
            </div>
          ) : saveFailed ? (
            <p className="gl-journey__hint" role="status">
              {ui.journey.saveFailed}
            </p>
          ) : null}
        </section>

        <LearnExplorer
          locale={locale}
          progress={progress}
          onChange={(next) => {
            if (next.active !== progress.active) setFromQuiz(false);
            changeProgress(next);
          }}
          focusRequest={focusRequest}
          quizReturn={fromQuiz ? { label: ui.quiz.backToQuiz, onClick: backToQuiz } : null}
        />

        <LearnQuiz locale={locale} questDone={questDone} questComplete={questComplete} onClaim={claimQuiz} onReadTopic={(id) => openTopic(id, true)} />
      </div>
    </div>
  );
}
