import { useEffect, useRef, useState } from 'react';
import type { Locale } from '../../i18n/I18nContext';
import {
  ACTION_LABELS,
  TOD_ASSETS,
  getTruthOrDareUiCopy,
  type CardSide,
} from './truthOrDareData';
import { DareTimer } from './DareTimer';
import { TruthOrDareFrontFace } from './TruthOrDareFrontFace';
import {
  canChooseTruth,
  getActiveCard,
  type TruthOrDareState,
} from './truthOrDareEngine';

interface TruthOrDareCardStageProps {
  readonly state: TruthOrDareState;
  readonly locale: Locale;
  readonly reducedMotion: boolean;
  readonly onPlay: () => void;
  readonly onChooseSide: (side: CardSide) => void;
  readonly onPull: () => void;
  readonly onDone: () => void;
  readonly onSkip: () => void;
  readonly onReshuffle: () => void;
  readonly onStop: () => void;
}

export function TruthOrDareCardStage({
  state,
  locale,
  reducedMotion,
  onPlay,
  onChooseSide,
  onPull,
  onDone,
  onSkip,
  onReshuffle,
  onStop,
}: TruthOrDareCardStageProps) {
  const labels = ACTION_LABELS[locale];
  const copy = getTruthOrDareUiCopy(locale);
  const activeCard = getActiveCard(state);
  const truthAllowed = canChooseTruth(state);
  const primaryActionRef = useRef<HTMLButtonElement>(null);
  const chooseSceneRef = useRef<HTMLDivElement>(null);
  const [readerNeeded, setReaderNeeded] = useState(false);

  // Move focus gently onto key interactive controls on major phase arrival
  useEffect(() => {
    if (
      state.phase === 'ready_to_pull' ||
      state.phase === 'ready_to_flip' ||
      state.phase === 'flipped' ||
      state.phase === 'session_done'
    ) {
      primaryActionRef.current?.focus({ preventScroll: true });
    }
  }, [state.phase]);

  // When a dialog (e.g. the penalty wheel) closes into the next turn the focused
  // control unmounts and focus falls back to <body>; land on the first usable
  // choice so keyboard users keep their place. Never steal focus otherwise.
  useEffect(() => {
    if (state.phase !== 'choosing') return;
    const active = document.activeElement;
    if (active && active !== document.body) return;
    chooseSceneRef.current
      ?.querySelector<HTMLButtonElement>('button:not([disabled])')
      ?.focus({ preventScroll: true });
  }, [state.phase]);

  /* ── Scene A: Arrival ────────────────────────────────────────────────── */
  if (state.phase === 'arrival') {
    return (
      <>
        <section
          className="tod-slot tod-slot--left tod-panel tod-intro"
          data-testid="tod-scene-arrival"
        >
          <p className="tod-panel__kicker">{copy.sessionPanelKicker}</p>
          <h1 className="tod-intro__title">{copy.arrivalHeading}</h1>
          <button
            type="button"
            className="tod-btn tod-btn--play"
            data-testid="tod-btn-play"
            onClick={onPlay}
          >
            <span>{copy.arrivalPlay}</span>
            <span className="tod-btn__arrow" aria-hidden="true">
              →
            </span>
          </button>
        </section>

        <div className="tod-slot tod-slot--center">
          <div className="tod-deck-preview" aria-hidden="true">
            <img className="tod-deck-shadow" src={TOD_ASSETS.deckShadow} alt="" />
            <div className="tod-deck-stack tod-deck-stack--idle">
              <div className="tod-mini-card tod-mini-card--back3">
                <img className="tod-mini-card__art" src={TOD_ASSETS.cardBackOriginal} alt="" />
              </div>
              <div className="tod-mini-card tod-mini-card--back2">
                <img className="tod-mini-card__art" src={TOD_ASSETS.cardBackOriginal} alt="" />
              </div>
              <div className="tod-mini-card tod-mini-card--top">
                <img className="tod-mini-card__art" src={TOD_ASSETS.cardBackOriginal} alt="" />
              </div>
            </div>
          </div>
        </div>

        <div className="tod-slot tod-slot--right tod-mascot-pair" aria-hidden="true">
          <img
            className="tod-mascot-pair__brainie"
            src={TOD_ASSETS.brainieMascot}
            alt=""
            width={200}
            height={200}
            draggable={false}
          />
          <img
            className="tod-mascot-pair__rootie"
            src={TOD_ASSETS.rootieMascot}
            alt=""
            width={200}
            height={200}
            draggable={false}
          />
        </div>
      </>
    );
  }

  /* ── Scene B: Immediate Multilayer Shuffle ───────────────────────────── */
  if (state.phase === 'shuffling') {
    return (
      <div
        className={`tod-slot tod-slot--center tod-stage-center tod-shuffle${reducedMotion ? ' is-reduced' : ''}`}
        data-testid="tod-scene-shuffle"
        role="status"
        aria-live="polite"
      >
        <div className="tod-shuffle__field" aria-hidden="true">
          <img className="tod-deck-shadow tod-shuffle__shadow" src={TOD_ASSETS.deckShadow} alt="" />
          <div className="tod-shuffle__stack">
            {[0, 1, 2, 3, 4].map((layer) => (
              <div key={layer} className={`tod-shuffle__card tod-shuffle__card--${layer}`}>
                <img className="tod-mini-card__art" src={TOD_ASSETS.cardBackOriginal} alt="" />
              </div>
            ))}
          </div>
        </div>
        <p className="tod-stage-caption">{copy.shufflingStatus}</p>
      </div>
    );
  }

  /* ── Scene C: Choose Truth vs Dare (BEFORE Draw) ─────────────────────── */
  if (state.phase === 'choosing') {
    return (
      <>
        <div
          className="tod-slot tod-slot--center tod-stage-center tod-choose"
          data-testid="tod-scene-choose"
          ref={chooseSceneRef}
        >
          <h2 className="tod-stage-heading">{copy.chooseHeading}</h2>

          <div className="tod-choice-grid">
            <button
              type="button"
              className={`tod-choice-card tod-choice-card--truth${!truthAllowed ? ' is-locked' : ''}`}
              data-testid="tod-choose-truth"
              disabled={!truthAllowed}
              aria-disabled={!truthAllowed}
              onClick={() => onChooseSide('truth')}
            >
              <div className="tod-choice-card__art">
                <img
                  src={TOD_ASSETS.brainieMascot}
                  alt="Brainie — Truth"
                  width={156}
                  height={156}
                  draggable={false}
                />
              </div>
              <div className="tod-choice-card__meta">
                <span className="tod-choice-card__mascot">{copy.truthMascotName}</span>
                <strong className="tod-choice-card__label">{copy.truthLabel}</strong>
              </div>
            </button>

            <button
              type="button"
              className="tod-choice-card tod-choice-card--dare"
              data-testid="tod-choose-dare"
              onClick={() => onChooseSide('dare')}
            >
              <div className="tod-choice-card__art">
                <img
                  src={TOD_ASSETS.rootieMascot}
                  alt="Rootie — Dare"
                  width={156}
                  height={156}
                  draggable={false}
                />
              </div>
              <div className="tod-choice-card__meta">
                <span className="tod-choice-card__mascot">{copy.dareMascotName}</span>
                <strong className="tod-choice-card__label">{copy.dareLabel}</strong>
              </div>
            </button>
          </div>
        </div>

        <aside className="tod-slot tod-slot--right tod-panel tod-rule-panel">
          <p className="tod-panel__kicker">{copy.chooseRuleTitle}</p>
          {!truthAllowed ? (
            <p className="tod-rule-lock-note" data-testid="tod-truth-locked-note" role="status">
              {copy.truthLockedHint}
            </p>
          ) : (
            <p className="tod-panel__text">{copy.chooseRuleBody}</p>
          )}
        </aside>
      </>
    );
  }

  /* ── Scene D & E: Pull + Digital 2-Face Flip ─────────────────────────── */
  if (
    (state.phase === 'ready_to_pull' ||
      state.phase === 'pulling' ||
      state.phase === 'ready_to_flip' ||
      state.phase === 'flipped') &&
    activeCard &&
    state.selectedSide
  ) {
    const side = state.selectedSide;
    const isFlipped = state.phase === 'flipped';
    const isPulling = state.phase === 'pulling';
    const isReadyToPull = state.phase === 'ready_to_pull';
    const isReadyToFlip = state.phase === 'ready_to_flip';

    const cardText =
      side === 'truth' ? activeCard.truthText[locale] : activeCard.dareText[locale];
    const showProofHint = side === 'dare' && activeCard.dareProof;
    const timerSec = side === 'dare' ? activeCard.dareTimerSec : null;

    return (
      <>
        <div
          className={`tod-slot tod-slot--center tod-stage-center tod-card-play tod-card-play--${state.phase}`}
          data-testid={`tod-scene-${state.phase}`}
        >
          <div className="tod-card-arena">
            {isReadyToPull || isPulling ? (
              <div className="tod-back-deck-anchor" aria-hidden="true">
                <img className="tod-deck-shadow" src={TOD_ASSETS.deckShadow} alt="" />
                <div className="tod-back-deck-stack">
                  <div className="tod-back-deck-sheet tod-back-deck-sheet--2">
                    <img className="tod-mini-card__art" src={TOD_ASSETS.cardBackOriginal} alt="" />
                  </div>
                  <div className="tod-back-deck-sheet tod-back-deck-sheet--1">
                    <img className="tod-mini-card__art" src={TOD_ASSETS.cardBackOriginal} alt="" />
                  </div>
                </div>
              </div>
            ) : null}

            <div
              className={`tod-flip-perspective${isReadyToPull ? ' is-deck-top' : ''}${
                isPulling ? ' is-pulling' : ''
              }${isReadyToFlip ? ' is-centered' : ''}${isFlipped ? ' is-flipped' : ''}`}
            >
              <div
                className={`tod-card-3d tod-card-3d--${side}${isFlipped ? ' is-flipped' : ''}`}
                onClick={() => {
                  if (isReadyToPull) onPull();
                }}
              >
                {/* Card Back (always sealed until Flip) */}
                <div className="tod-card-face tod-card-face--back" aria-hidden={isFlipped}>
                  <img
                    className="tod-card-back__art"
                    src={TOD_ASSETS.cardBackOriginal}
                    alt=""
                    aria-hidden="true"
                    width={630}
                    height={1080}
                    draggable={false}
                  />
                </div>

                {/* Card Front — ONLY the selected face gets a text node (never the unchosen side) */}
                <div
                  className={`tod-card-face tod-card-face--front tod-card-face--${side}`}
                  data-testid={isFlipped ? `tod-revealed-${side}` : undefined}
                  aria-hidden={!isFlipped}
                >
                  {isFlipped ? (
                    <TruthOrDareFrontFace
                      pairId={activeCard.pairId}
                      side={side}
                      text={cardText}
                      locale={locale}
                      onFallbackChange={setReaderNeeded}
                    />
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          {isPulling ? (
            <p className="tod-stage-hint" role="status" aria-live="polite">
              {copy.pullingStatus}
            </p>
          ) : null}
          {isReadyToFlip ? (
            <p className="tod-stage-hint" role="status" aria-live="polite">
              {copy.readyToFlipHint}
            </p>
          ) : null}
        </div>

        {/* Action HUD — everything that is not the card itself */}
        <aside className="tod-slot tod-slot--right tod-panel tod-action-panel" data-testid="tod-action-panel">
          <p className="tod-panel__chip">{copy.turnSideLabel(side)}</p>
          <h2 className="tod-panel__title">{copy.turnTitle}</h2>

          {isReadyToPull ? (
            <>
              <p className="tod-panel__text">{copy.readyToPullHint}</p>
              <button
                ref={primaryActionRef}
                type="button"
                className="tod-btn tod-btn--primary"
                data-testid="tod-btn-draw"
                onClick={onPull}
              >
                {labels.draw}
              </button>
            </>
          ) : null}

          {isFlipped ? (
            <>
              <p className="tod-panel__text tod-panel__text--soft">{copy.cardHiddenFaceNote}</p>

              {readerNeeded ? (
                <div className="tod-reader" data-testid="tod-reader" lang={locale}>
                  <p className="tod-reader__title">{copy.readerTitle}</p>
                  <p className="tod-reader__text">{cardText}</p>
                  <p className="tod-panel__text tod-panel__text--soft">{copy.readerNote}</p>
                </div>
              ) : null}

              {showProofHint ? <p className="tod-panel__text">{copy.proofHint}</p> : null}

              {timerSec ? (
                <DareTimer key={activeCard.pairId} seconds={timerSec} locale={locale} />
              ) : null}

              <div className="tod-action-panel__buttons" data-testid="tod-flipped-actions">
                <button
                  ref={primaryActionRef}
                  type="button"
                  className="tod-btn tod-btn--done"
                  data-testid="tod-btn-done"
                  onClick={onDone}
                >
                  {labels.done} ✓
                </button>
                <button
                  type="button"
                  className="tod-btn tod-btn--skip"
                  data-testid="tod-btn-skip"
                  onClick={onSkip}
                >
                  {copy.skipPenaltyLabel}
                </button>
                <p className="tod-panel__text tod-panel__text--soft">{copy.skipPenaltyExplain}</p>
              </div>
            </>
          ) : null}
        </aside>
      </>
    );
  }

  /* While the penalty wheel dialog is open the stage stays empty; it must not show the end-of-session message. */
  if (
    state.phase === 'wheel_ready' ||
    state.phase === 'wheel_spinning' ||
    state.phase === 'wheel_result'
  ) {
    return <div className="tod-slot tod-slot--center tod-stage-center" aria-hidden="true" />;
  }

  /* ── Scene G: Session Complete (all cards drawn without repeats) ─────── */
  return (
    <div
      className="tod-slot tod-slot--center tod-stage-center tod-panel tod-done-box"
      data-testid="tod-scene-done"
    >
      <img className="tod-done-box__sparkles" src={TOD_ASSETS.sparkles} alt="" aria-hidden="true" />
      <h2 className="tod-stage-heading">{copy.sessionDoneTitle}</h2>
      <p className="tod-subtitle">{copy.sessionDoneBody}</p>
      <div className="tod-tiny-actions">
        <button
          ref={primaryActionRef}
          type="button"
          className="tod-btn tod-btn--primary"
          data-testid="tod-btn-reshuffle-done"
          onClick={onReshuffle}
        >
          {labels.shuffle}
        </button>
        <button type="button" className="tod-btn tod-btn--ghost" onClick={onStop}>
          {labels.stop}
        </button>
      </div>
    </div>
  );
}
