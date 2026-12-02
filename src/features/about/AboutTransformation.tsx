import { useRef, useState, type KeyboardEvent } from 'react';
import { ABOUT_ASSETS, ABOUT_SCENES, ABOUT_STORY } from '../../data/about';
import type { Locale } from '../../i18n/I18nContext';
import { publicUrl } from '../../utils/publicUrl';

const MEDIA = [ABOUT_ASSETS.media1, ABOUT_ASSETS.media2, ABOUT_ASSETS.media3, ABOUT_ASSETS.media4, ABOUT_ASSETS.media5, ABOUT_ASSETS.media6] as const;
/** The second tile is the one that is kept. */
const KEPT_INDEX = 1;

/**
 * The root branches of kit `assets/transform/roots.svg`, inlined so each branch can draw itself (pathLength=1).
 * Three groups: trunk roots, side roots and fine roots; they start one after another when the seedling grows.
 */
function Roots() {
  return (
    <svg className="aw-roots" viewBox="0 0 600 250" aria-hidden="true" focusable="false">
      <g className="aw-roots__g aw-roots__g--1" fill="none" stroke="#ba8c50" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
        <path pathLength={1} d="M300 7Q289 53 226 81T114 184L31 235" />
        <path pathLength={1} d="M300 7Q320 53 394 85T504 181L580 235" />
        <path pathLength={1} d="M300 7Q318 80 291 127T306 244" />
      </g>
      <g className="aw-roots__g aw-roots__g--2" fill="none" stroke="#d3ab6f" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <path pathLength={1} d="M226 81Q175 70 135 106L54 135" />
        <path pathLength={1} d="M183 117Q204 153 159 202" />
        <path pathLength={1} d="M114 184L67 177" />
        <path pathLength={1} d="M394 85Q453 67 513 117L558 124" />
        <path pathLength={1} d="M458 141Q422 169 449 229" />
        <path pathLength={1} d="M504 181L544 170" />
        <path pathLength={1} d="M291 127L242 167L218 235" />
        <path pathLength={1} d="M303 174L350 197L366 241" />
      </g>
      <g className="aw-roots__g aw-roots__g--3" fill="none" stroke="#eed197" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path pathLength={1} d="M135 106L106 89" />
        <path pathLength={1} d="M67 177L38 191" />
        <path pathLength={1} d="M159 202L126 240" />
        <path pathLength={1} d="M513 117L534 91" />
        <path pathLength={1} d="M449 229L414 243" />
        <path pathLength={1} d="M242 167L210 158" />
        <path pathLength={1} d="M350 197L389 185" />
      </g>
    </svg>
  );
}

/**
 * 02 — From Brainrot to Brainroot. One persistent stage with three states (scroll / keep / root), driven by buttons only:
 * no scroll position, no autoplay, no unmounting. Every layer is its own element; state changes are CSS transitions.
 * The step stays selected when the language changes because the state lives here and only the copy changes.
 */
export function AboutTransformation({ locale }: { readonly locale: Locale }) {
  const [step, setStep] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const steps = ABOUT_STORY.steps;
  const current = steps[step];

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % steps.length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index + steps.length - 1) % steps.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = steps.length - 1;
    else return;
    event.preventDefault();
    setStep(next);
    buttons.current[next]?.focus();
  }

  return (
    <section className="aw-scene aw-transform" id="transformation" aria-labelledby="about-story-heading" data-testid="about-scene-transformation">
      <div className="aw-shell aw-transform__grid">
        <div className="aw-transform__copy">
          <p className="aw-eyebrow">{ABOUT_SCENES.transformation[locale]}</p>
          <h2 className="aw-h2" id="about-story-heading">
            {ABOUT_STORY.heading[locale]}
          </h2>
          <div className="aw-steps" role="group" aria-label={ABOUT_STORY.groupLabel[locale]}>
            {steps.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className="aw-steps__btn"
                aria-pressed={step === i}
                data-step-id={s.id}
                ref={(el) => {
                  buttons.current[i] = el;
                }}
                onClick={() => setStep(i)}
                onKeyDown={(e) => onKeyDown(e, i)}
              >
                0{i + 1} · {s.title[locale]}
              </button>
            ))}
          </div>
          <div className="aw-steps__copy" aria-live="polite" aria-atomic="true" data-testid="about-story-copy">
            <h3>{current.title[locale]}</h3>
            <p>{current.text[locale]}</p>
          </div>
        </div>

        <div className="aw-stage" data-step={step} data-state={current.id} role="img" aria-label={current.alt[locale]} data-testid="about-stage">
          <span className="aw-stage__glow" aria-hidden="true" />
          <span className="aw-stage__ring" aria-hidden="true" />
          {MEDIA.map((src, i) => (
            <img
              key={src}
              className={`aw-media aw-media--${i + 1}${i === KEPT_INDEX ? ' aw-media--kept' : ''}`}
              src={publicUrl(src)}
              alt=""
              width={600}
              height={375}
              decoding="async"
              draggable={false}
            />
          ))}
          <img className="aw-book" src={publicUrl(ABOUT_ASSETS.journal)} alt="" width={410} height={191} decoding="async" draggable={false} />
          <Roots />
          <img className="aw-sprout" src={publicUrl(ABOUT_ASSETS.sprout)} alt="" width={475} height={448} decoding="async" draggable={false} />
        </div>
      </div>
    </section>
  );
}
