import { ABOUT_ASSETS, ABOUT_ENDING, ABOUT_SCENES } from '../../data/about';
import type { Locale } from '../../i18n/I18nContext';
import { publicUrl } from '../../utils/publicUrl';

/** 05 — Growing together: the sunset valley, the two original mascots on the left, closing words and roles on the right. No CTA. */
export function AboutEnding({ locale }: { readonly locale: Locale }) {
  const [brainie, rootie] = ABOUT_ENDING.mascots;
  return (
    <section className="aw-scene aw-ending" id="ending" aria-labelledby="about-ending-heading" data-testid="about-scene-ending">
      <img
        className="aw-ending__bg"
        src={publicUrl(ABOUT_ASSETS.endingValley)}
        alt=""
        width={1774}
        height={887}
        loading="lazy"
        decoding="async"
        draggable={false}
      />
      <span className="aw-ending__veil" aria-hidden="true" />
      <div className="aw-pair aw-ending__pair">
        <img src={publicUrl(ABOUT_ASSETS.brainie)} alt={brainie.name} width={384} height={384} loading="lazy" decoding="async" draggable={false} />
        <img src={publicUrl(ABOUT_ASSETS.rootie)} alt={rootie.name} width={384} height={384} loading="lazy" decoding="async" draggable={false} />
      </div>
      <div className="aw-shell aw-ending__inner">
        <div className="aw-ending__copy">
          <p className="aw-eyebrow aw-eyebrow--paper">{ABOUT_SCENES.ending[locale]}</p>
          <h2 className="aw-h2" id="about-ending-heading">
            {ABOUT_ENDING.heading[locale]}
          </h2>
          <p className="aw-ending__text">{ABOUT_ENDING.text[locale]}</p>
          <ul className="aw-audience" aria-label={ABOUT_ENDING.audienceLabel[locale]} data-testid="about-audience">
            {ABOUT_ENDING.audience.map((a) => (
              <li key={a.vi}>{a[locale]}</li>
            ))}
          </ul>
          <div className="aw-roles" role="group" aria-label={ABOUT_ENDING.rolesLabel[locale]}>
            {ABOUT_ENDING.mascots.map((m) => (
              <p key={m.name}>
                <b>
                  {m.name} — {m.role[locale]}.
                </b>{' '}
                {m.text[locale]}
              </p>
            ))}
          </div>
          <p className="aw-ending__slogan">{ABOUT_ENDING.slogan}</p>
          <p className="aw-ending__tagline">{ABOUT_ENDING.tagline[locale]}</p>
        </div>
      </div>
    </section>
  );
}
