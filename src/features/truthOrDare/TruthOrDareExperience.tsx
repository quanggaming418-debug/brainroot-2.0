import { useCallback, useEffect, useRef, useState } from 'react';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { useI18n } from '../../i18n/I18nContext';
import { BrainieFaqPopover } from './BrainieFaqPopover';
import { GreenPenaltyWheelModal } from './GreenPenaltyWheelModal';
import { HardcoverRulebookModal } from './HardcoverRulebookModal';
import { TruthOrDareCardStage } from './TruthOrDareCardStage';
import {
  ACTION_LABELS,
  TOD_ASSETS,
  getTruthOrDareUiCopy,
  type CardSide,
} from './truthOrDareData';
import {
  advanceAfterWheel,
  chooseSideBeforeDraw,
  completeCurrentTurn,
  createInitialTruthOrDareState,
  finishPenaltyWheelSpin,
  finishPullCard,
  finishShuffle,
  flipSelectedCard,
  reshuffleRemainingDeck,
  skipToPenaltyWheel,
  spinPenaltyWheel,
  startAndShuffleSession,
  startPullCard,
  stopTruthOrDareSession,
  type TruthOrDareState,
} from './truthOrDareEngine';

export default function TruthOrDareExperience() {
  const { locale } = useI18n();
  const labels = ACTION_LABELS[locale];
  const copy = getTruthOrDareUiCopy(locale);

  const [state, setState] = useState<TruthOrDareState>(() =>
    createInitialTruthOrDareState(),
  );
  const [rulebookOpen, setRulebookOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const timerRef = useRef<number | null>(null);

  const clearPendingTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    return () => clearPendingTimer();
  }, [clearPendingTimer]);

  /* Auto-complete timed transitions cleanly (respecting reduced-motion) */
  useEffect(() => {
    clearPendingTimer();

    if (state.phase === 'shuffling') {
      timerRef.current = window.setTimeout(
        () => setState((prev) => finishShuffle(prev)),
        reducedMotion ? 160 : 1250,
      );
    } else if (state.phase === 'pulling') {
      timerRef.current = window.setTimeout(
        () => setState((prev) => finishPullCard(prev)),
        reducedMotion ? 80 : 520,
      );
    } else if (state.phase === 'ready_to_flip') {
      // Draw + flip are one gesture: the card flips itself right after it lands.
      timerRef.current = window.setTimeout(
        () => setState((prev) => flipSelectedCard(prev)),
        reducedMotion ? 0 : 180,
      );
    } else if (state.phase === 'wheel_spinning') {
      timerRef.current = window.setTimeout(
        () => setState((prev) => finishPenaltyWheelSpin(prev)),
        reducedMotion ? 260 : 3500,
      );
    }

    return () => clearPendingTimer();
  }, [state.phase, state.shuffleCount, reducedMotion, clearPendingTimer]);

  const handlePlay = useCallback(() => {
    setState((prev) => startAndShuffleSession(prev));
  }, []);

  const handleReshuffle = useCallback(() => {
    setState((prev) => reshuffleRemainingDeck(prev));
  }, []);

  const handleChooseSide = useCallback((side: CardSide) => {
    setState((prev) => chooseSideBeforeDraw(prev, side));
  }, []);

  const handlePull = useCallback(() => {
    setState((prev) => startPullCard(prev));
  }, []);

  const handleDone = useCallback(() => {
    setState((prev) => completeCurrentTurn(prev));
  }, []);

  const handleSkip = useCallback(() => {
    setState((prev) => skipToPenaltyWheel(prev));
  }, []);

  const handleSpinWheel = useCallback(() => {
    setState((prev) => spinPenaltyWheel(prev));
  }, []);

  const handleNextAfterWheel = useCallback(() => {
    setState((prev) => advanceAfterWheel(prev));
  }, []);

  const handleStop = useCallback(() => {
    clearPendingTimer();
    setState((prev) => stopTruthOrDareSession(prev));
  }, [clearPendingTimer]);

  const isInSession = state.phase !== 'arrival';

  return (
    <div className="tod-page">
      <section
        className="tod-tabletop"
        aria-label={copy.experienceAria}
        data-phase={state.phase}
      >
        {/* Breadcrumb pill + overlay header: same chrome as Green Quest / Learn / Connect */}
        <div className="gpl-breadcrumbs">
          <Breadcrumbs
            items={[
              { label: copy.breadcrumbHome, to: '/' },
              { label: 'Green Play', to: '/games' },
              { label: labels.play },
            ]}
          />
        </div>

        {/* Garden table backdrop (original artwork; decorative) */}
        <img
          className="tod-tabletop__table"
          src={TOD_ASSETS.gardenTable}
          alt=""
          aria-hidden="true"
          decoding="async"
          width={1672}
          height={941}
        />

        {/* After the arrival screen (which has the visible h1) every scene keeps one page-level heading. */}
        {isInSession ? <h1 className="sr-only">{copy.arrivalHeading}</h1> : null}

        {/* Rules trigger — the only floating control; everything else lives in the three panels */}
        <div className="tod-hud">
          <button
            type="button"
            className="tod-hud__pill tod-hud__rules"
            data-testid="tod-btn-rules"
            aria-label={`${labels.rules}: ${copy.rulesIconTitle}`}
            title={copy.rulesIconTitle}
            onClick={() => setRulebookOpen(true)}
          >
            {labels.rules}
          </button>
        </div>

        {/* Three-column table: Session HUD | Card Stage | Action HUD */}
        <div className="tod-table">
          {isInSession ? (
            <section
              className="tod-slot tod-slot--left tod-panel tod-session-panel"
              aria-label={copy.sessionPanelTitle}
            >
              <div className="tod-session-panel__head">
                <h2 className="tod-panel__title">{copy.sessionPanelTitle}</h2>
                <strong className="tod-session-panel__count" data-testid="tod-deck-counter">
                  {state.remainingIds.length}
                  <small>/{state.deck.length}</small>
                </strong>
              </div>
              <p className="tod-panel__text tod-panel__text--soft">{copy.sessionCardsLeft}</p>
              <div
                className="tod-session-panel__bar"
                role="progressbar"
                aria-label={copy.remainingCardsLabel(state.remainingIds.length, state.deck.length)}
                aria-valuemin={0}
                aria-valuemax={state.deck.length}
                aria-valuenow={state.remainingIds.length}
              >
                <span
                  style={{
                    width: `${state.deck.length ? (state.remainingIds.length / state.deck.length) * 100 : 0}%`,
                  }}
                />
              </div>
              <div className="tod-session-panel__buttons">
                <button
                  type="button"
                  className="tod-btn tod-btn--ghost"
                  data-testid="tod-hud-shuffle"
                  disabled={
                    state.phase === 'shuffling' ||
                    state.phase === 'pulling' ||
                    state.phase === 'wheel_spinning'
                  }
                  onClick={handleReshuffle}
                >
                  {labels.shuffle}
                </button>
                <button
                  type="button"
                  className="tod-btn tod-btn--ghost"
                  data-testid="tod-hud-stop"
                  onClick={handleStop}
                >
                  {labels.stop}
                </button>
              </div>
              <p className="tod-panel__text tod-panel__text--soft">{copy.sessionNoRepeat}</p>
            </section>
          ) : null}

          <TruthOrDareCardStage
            state={state}
            locale={locale}
            reducedMotion={reducedMotion}
            onPlay={handlePlay}
            onChooseSide={handleChooseSide}
            onPull={handlePull}
            onDone={handleDone}
            onSkip={handleSkip}
            onReshuffle={handleReshuffle}
            onStop={handleStop}
          />
        </div>

        {/* Floating Official Brainie Offline Rules FAQ */}
        <BrainieFaqPopover locale={locale} reducedMotion={reducedMotion} />
      </section>

      {/* 15-? Mystery Green Penalty Wheel Modal */}
      <GreenPenaltyWheelModal
        state={state}
        locale={locale}
        reducedMotion={reducedMotion}
        onSpin={handleSpinWheel}
        onNextAfterWheel={handleNextAfterWheel}
        onStopSession={handleStop}
      />

      {/* Hardcover Storybook Rulebook Modal */}
      <HardcoverRulebookModal
        open={rulebookOpen}
        locale={locale}
        reducedMotion={reducedMotion}
        onClose={() => setRulebookOpen(false)}
      />
    </div>
  );
}
