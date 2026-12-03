import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { getFactById } from '../../data/learnFacts';
import type { Locale } from '../../i18n/I18nContext';
import { LEARN_ASSETS } from './learnAssets';
import { getGreenLearnCopy } from '../../i18n/siteCopy';
import { LEARN_COPY } from './learnCopy';
import { CheckIcon, CrossIcon, ExternalIcon } from './LearnIcons';
import { createQuizRound, scoreRound, type QuizRoundItem } from './quizEngine';

/** Green Quest Q-05: "answer the Quiz and get at least 4 out of 5 right". */
export const QUIZ_PASS_SCORE = 4;

type Phase = 'intro' | 'question' | 'result';
export type QuizClaimStatus = 'recorded' | 'already' | 'failed';

interface AnswerRecord {
  /** Position the player clicked (in the shuffled order that was on screen). */
  readonly position: number;
  readonly correct: boolean;
}

interface LearnQuizProps {
  readonly locale: Locale;
  /** Q-05 is already done in the Quest board (read fresh by the page). */
  readonly questDone: boolean;
  /** Quest progress is complete (12/12) after Q-05 — used only to point at the certificate. */
  readonly questComplete: boolean;
  /** Records Q-05 in the Quest board; only ever called after a click on the claim button. */
  readonly onClaim: () => QuizClaimStatus;
  /** Opens a topic in the explorer. The quiz round and result stay exactly as they are. */
  readonly onReadTopic: (topicId: string) => void;
}

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

export function LearnQuiz({ locale, questDone, questComplete, onClaim, onReadTopic }: LearnQuizProps) {
  const ui = LEARN_COPY[locale].quiz;
  const topicTitles = new Map(getGreenLearnCopy(locale).topics.map((t) => [t.id, t.topicTitle]));
  const [phase, setPhase] = useState<Phase>('intro');
  const [round, setRound] = useState<QuizRoundItem[]>([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [showReview, setShowReview] = useState(false);
  const [claim, setClaim] = useState<QuizClaimStatus | null>(null);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const claimNoteRef = useRef<HTMLParagraphElement>(null);
  const reviewRef = useRef<HTMLHeadingElement>(null);
  /** Move focus to the new heading after a state change the user caused (never on first paint). */
  const focusHeading = useRef(false);
  const focusClaimNote = useRef(false);
  const focusReview = useRef(false);

  const item = phase === 'question' ? round[index] : null;
  const answered = picked !== null;
  const score = scoreRound(answers.map((a) => a.correct));
  const complete = phase === 'result' && answers.length === round.length && round.length > 0;
  const passed = complete && score >= QUIZ_PASS_SCORE;

  /** Topics behind the wrong answers, with how many questions each one covers (one hint per topic). */
  const revisit: { id: string; count: number }[] = [];
  if (complete) {
    round.forEach((entry, i) => {
      if (answers[i]?.correct !== false) return;
      const found = revisit.find((r) => r.id === entry.question.topicId);
      if (found) found.count += 1;
      else revisit.push({ id: entry.question.topicId, count: 1 });
    });
  }

  type MascotKey = 'thinking' | 'correct' | 'wrong';
  const mascot = (key: MascotKey) => {
    const src = { thinking: LEARN_ASSETS.mascots.brainieThinking, correct: LEARN_ASSETS.mascots.brainieExcited, wrong: LEARN_ASSETS.mascots.rootieIdea }[key];
    return <img key={key} className="gl-quiz__mascot" data-mascot={key} src={src} alt="" aria-hidden="true" width={104} height={96} decoding="async" />;
  };

  useEffect(() => {
    if (!focusHeading.current) return;
    focusHeading.current = false;
    headingRef.current?.focus({ preventScroll: true });
  }, [phase, index]);

  useEffect(() => {
    if (picked !== null) nextRef.current?.focus({ preventScroll: true });
  }, [picked]);

  useEffect(() => {
    if (!focusClaimNote.current || !claim) return;
    focusClaimNote.current = false;
    claimNoteRef.current?.focus({ preventScroll: true });
  }, [claim]);

  const choose = useCallback(
    (position: number) => {
      if (!item || picked !== null) return;
      setPicked(position);
      setAnswers((prev) => [...prev, { position, correct: item.choices[position].isCorrect }]);
    },
    [item, picked],
  );

  const start = () => {
    setRound(createQuizRound());
    setIndex(0);
    setPicked(null);
    setAnswers([]);
    setShowReview(false);
    setClaim(null);
    focusHeading.current = true;
    setPhase('question');
  };

  const advance = () => {
    if (!answered) return;
    focusHeading.current = true;
    setPicked(null);
    if (index + 1 >= round.length) setPhase('result');
    else setIndex((i) => i + 1);
  };

  const handleClaim = () => {
    if (!passed || questDone) return; // never before 5 answers, never below 4/5, never twice
    focusClaimNote.current = true;
    setClaim(onClaim());
  };

  const toggleReview = () => {
    if (!showReview) focusReview.current = true;
    setShowReview((open) => !open);
  };

  useEffect(() => {
    if (!showReview || !focusReview.current) return;
    focusReview.current = false;
    reviewRef.current?.focus();
  }, [showReview]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (phase !== 'question' || answered) return;
    if (event.altKey || event.ctrlKey || event.metaKey || isEditable(event.target)) return;
    if (!/^[1-4]$/.test(event.key)) return;
    event.preventDefault();
    choose(Number(event.key) - 1);
  };

  const sourceLink = (factId: string) => {
    const fact = getFactById(factId);
    if (!fact) return null;
    return (
      <a
        className="gl-quiz__source-link"
        href={fact.source.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${ui.source}: ${fact.source.name}${fact.source.year ? ` (${fact.source.year})` : ''} (${LEARN_COPY[locale].panel.opens})`}
      >
        {fact.source.name}
        {fact.source.year ? ` (${fact.source.year})` : ''}
        <ExternalIcon />
      </a>
    );
  };

  /* ── Intro ───────────────────────────────────────────────────────────── */
  if (phase === 'intro') {
    return (
      <section className="gl-quiz" id="quiz" tabIndex={-1} aria-label={ui.eyebrow} data-testid="learn-quiz" data-phase="intro">
        <div className="gl-quiz__intro">
          <figure className="gl-quiz__art">
            <img src={LEARN_ASSETS.quiz.intro} alt="" width={724} height={543} loading="lazy" decoding="async" />
          </figure>
          <div className="gl-quiz__intro-copy">
            <p className="gl-eyebrow">{ui.eyebrow}</p>
            <h2 className="gl-quiz__title" ref={headingRef} tabIndex={-1}>
              {ui.introHeading}
            </h2>
            <p className="gl-quiz__body">{ui.introBody}</p>
            <ul className="gl-quiz__facts">
              <li>{ui.introMeta}</li>
              <li>{ui.introGoal}</li>
              <li>{ui.keyHint}</li>
            </ul>
            <button type="button" className="gl-btn gl-btn--primary gl-btn--lg" data-testid="learn-quiz-start" onClick={start}>
              {ui.start}
            </button>
          </div>
        </div>
      </section>
    );
  }

  /* ── Result ──────────────────────────────────────────────────────────── */
  if (phase === 'result') {
    return (
      <section className="gl-quiz" id="quiz" tabIndex={-1} aria-label={ui.eyebrow} data-testid="learn-quiz" data-phase="result">
        {mascot(passed ? 'correct' : 'thinking')}
        <div className="gl-quiz__result">
          <figure className="gl-quiz__spot">
            <img
              src={passed ? LEARN_ASSETS.quiz.success : LEARN_ASSETS.quiz.retry}
              alt=""
              width={passed ? 228 : 337}
              height={passed ? 163 : 144}
              decoding="async"
            />
          </figure>
          <div className="gl-quiz__result-copy">
            <p className="gl-eyebrow">{ui.eyebrow}</p>
            <h2 className="gl-quiz__title" ref={headingRef} tabIndex={-1}>
              {passed ? ui.resultPass : ui.resultFail}
            </h2>
            <p className="gl-quiz__score" role="status" data-testid="learn-quiz-score">
              <strong>{score}</strong> / {round.length}
              <span className="gl-visually-hidden"> — {ui.score(score, round.length)}</span>
            </p>
            <p className="gl-quiz__body">{passed ? ui.passNote : ui.failNote}</p>

            {revisit.length > 0 ? (
              <div className="gl-revisit" data-testid="learn-revisit">
                <span className="gl-revisit__label">{ui.revisit}:</span>
                {revisit.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className="gl-chip"
                    data-testid={`learn-revisit-${r.id}`}
                    onClick={() => onReadTopic(r.id)}
                  >
                    {topicTitles.get(r.id)} · {ui.questionCount(r.count)}
                  </button>
                ))}
              </div>
            ) : null}

            {passed ? (
              <div className="gl-claim" data-testid="learn-claim">
                {questDone ? null : (
                  <>
                    <button type="button" className="gl-btn gl-btn--primary" data-testid="learn-claim-btn" onClick={handleClaim}>
                      {ui.claim}
                    </button>
                    <p className="gl-claim__hint">{ui.selfReport}</p>
                  </>
                )}
                {claim === 'failed' ? (
                  <p className="gl-claim__note is-error" role="status" tabIndex={-1} ref={claimNoteRef} data-testid="learn-claim-status">
                    {ui.claimFailed}
                  </p>
                ) : null}
                {questDone ? (
                  <p className="gl-claim__note is-ok" role="status" tabIndex={-1} ref={claimNoteRef} data-testid="learn-claim-status">
                    <CheckIcon /> {claim === 'recorded' ? ui.claimed : ui.alreadyDone}
                  </p>
                ) : null}
                {questDone && questComplete ? <p className="gl-claim__all">{ui.allDone}</p> : null}
                {questDone ? (
                  <Link className="gl-btn gl-btn--ghost" to="/quest">
                    {ui.viewQuest} →
                  </Link>
                ) : null}
              </div>
            ) : null}

            <div className="gl-quiz__result-actions">
              <button
                type="button"
                className="gl-btn gl-btn--ghost"
                aria-expanded={showReview}
                aria-controls="gl-review"
                data-testid="learn-review-toggle"
                onClick={toggleReview}
              >
                {showReview ? ui.hideReview : ui.review}
              </button>
              <button type="button" className="gl-btn gl-btn--ghost" data-testid="learn-quiz-again" onClick={start}>
                {ui.again}
              </button>
            </div>
          </div>
        </div>

        <div className="gl-review" id="gl-review" hidden={!showReview}>
          <h3 className="gl-review__heading" ref={reviewRef} tabIndex={-1}>
            {ui.reviewHeading}
          </h3>
          <ol className="gl-review__list">
            {round.map((entry, i) => {
              const answer = answers[i];
              if (!answer) return null;
              const q = entry.question;
              const chosen = entry.choices[answer.position];
              return (
                <li key={q.id} className={`gl-review__item${answer.correct ? ' is-right' : ' is-wrong'}`}>
                  <details open={!answer.correct}>
                    <summary>
                      <span className="gl-review__mark">
                        {answer.correct ? <CheckIcon /> : <CrossIcon />}
                        {answer.correct ? ui.reviewRight : ui.reviewWrong}
                      </span>
                      <span className="gl-review__q" lang={locale}>
                        {q.q[locale]}
                      </span>
                    </summary>
                    <div className="gl-review__body">
                      {answer.correct ? null : (
                        <p>
                          {ui.yourChoice} <strong lang={locale}>{q.options[locale][chosen.originalIndex]}</strong>
                        </p>
                      )}
                      <p>
                        {ui.correctAnswerIs} <strong lang={locale}>{q.options[locale][q.answer]}</strong>
                      </p>
                      <p lang={locale}>{q.explain[locale]}</p>
                      <p className="gl-review__source">
                        {ui.source}: {sourceLink(q.factId)}
                      </p>
                      {answer.correct ? null : (
                        <button
                          type="button"
                          className="gl-chip"
                          data-testid={`learn-reread-${q.id}`}
                          onClick={() => onReadTopic(q.topicId)}
                        >
                          {ui.readAgain}: {topicTitles.get(q.topicId)} →
                        </button>
                      )}
                    </div>
                  </details>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    );
  }

  /* ── Question ────────────────────────────────────────────────────────── */
  const q = item!.question;
  const wasCorrect = answered && item!.choices[picked].isCorrect;

  return (
    <section
      className="gl-quiz"
      id="quiz"
      tabIndex={-1}
      aria-label={ui.eyebrow}
      data-testid="learn-quiz"
      data-phase="question"
      onKeyDown={onKeyDown}
    >
      <div className="gl-quiz__top">
        <p className="gl-eyebrow">
          {ui.eyebrow} · <span data-testid="learn-quiz-progress">{ui.progress(index + 1, round.length)}</span>
        </p>
        <ol className="gl-quiz__steps" aria-hidden="true">
          {round.map((entry, i) => (
            <li
              key={entry.question.id}
              className={`${i < index || (i === index && answered) ? 'is-done' : ''}${i === index ? ' is-current' : ''}`}
            />
          ))}
        </ol>
      </div>

      {mascot(!answered ? 'thinking' : wasCorrect ? 'correct' : 'wrong')}

      <h2 className="gl-quiz__question" ref={headingRef} tabIndex={-1} lang={locale} data-testid="learn-quiz-question">
        {q.q[locale]}
      </h2>

      <div className="gl-quiz__options" role="group" aria-label={ui.groupAria}>
        {item!.choices.map((choice, position) => {
          const isPicked = position === picked;
          const state = !answered ? '' : choice.isCorrect ? ' is-correct' : isPicked ? ' is-wrong' : ' is-muted';
          return (
            <button
              key={choice.originalIndex}
              type="button"
              className={`gl-option${state}`}
              data-testid={`learn-quiz-option-${position}`}
              data-correct={choice.isCorrect ? 'true' : 'false'}
              disabled={answered}
              onClick={() => choose(position)}
            >
              <span className="gl-option__key" aria-hidden="true">
                {position + 1}
              </span>
              <span className="gl-option__text" lang={locale}>
                {q.options[locale][choice.originalIndex]}
              </span>
              {answered && choice.isCorrect ? (
                <span className="gl-option__tag">
                  <CheckIcon /> {ui.reviewRight}
                </span>
              ) : null}
              {answered && !choice.isCorrect && isPicked ? (
                <span className="gl-option__tag">
                  <CrossIcon /> {ui.yourChoice.replace(/:$/, '')}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {answered ? null : <p className="gl-quiz__hint">{ui.keyHint}</p>}

      <div className="gl-quiz__feedback" role="status" aria-live="polite">
        {answered ? (
          <div className={`gl-feedback${wasCorrect ? ' is-correct' : ' is-wrong'}`}>
            <p className="gl-feedback__verdict">
              {wasCorrect ? <CheckIcon /> : <CrossIcon />}
              {wasCorrect ? ui.correct : ui.wrong}
              {!wasCorrect ? (
                <span className="gl-feedback__answer">
                  {' '}
                  {ui.correctAnswerIs} <strong lang={locale}>{q.options[locale][q.answer]}</strong>
                </span>
              ) : null}
            </p>
            <p className="gl-feedback__explain" lang={locale}>
              {q.explain[locale]}
            </p>
            <p className="gl-feedback__source">
              {ui.source}: {sourceLink(q.factId)}
            </p>
          </div>
        ) : null}
      </div>

      {answered ? (
        <button ref={nextRef} type="button" className="gl-btn gl-btn--primary" data-testid="learn-quiz-next" onClick={advance}>
          {index + 1 >= round.length ? ui.finish : ui.next} →
        </button>
      ) : null}
    </section>
  );
}
