import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ABOUT_ASSETS, ABOUT_SCENES, ABOUT_WORLD } from '../../data/about';
import type { Locale } from '../../i18n/I18nContext';
import { publicUrl } from '../../utils/publicUrl';

/**
 * 03 — The Brainroot world: the diorama map at its native 1672x941 ratio (never cropped), four equal links placed at the
 * anchors from the kit's map-anchors.json, and the three steps of learning underneath. Links use the router, so the base path is right.
 */
export function AboutWorld({ locale }: { readonly locale: Locale }) {
  return (
    <section className="aw-scene aw-world" id="world" aria-labelledby="about-world-heading" data-testid="about-scene-world">
      <div className="aw-shell aw-world__grid">
        <div className="aw-world__copy">
          <div className="aw-world__intro">
            <p className="aw-eyebrow aw-eyebrow--forest">{ABOUT_SCENES.world[locale]}</p>
            <h2 className="aw-h2" id="about-world-heading">
              {ABOUT_WORLD.heading[locale]}
            </h2>
            <p className="aw-world__lede">{ABOUT_WORLD.intro[locale]}</p>
          </div>
          <ol className="aw-method" aria-label={ABOUT_WORLD.methodLabel[locale]}>
            {ABOUT_WORLD.method.map((m, i) => (
              <li key={m.id}>
                <b>
                  0{i + 1} · {m.title[locale]}
                </b>
                <p>{m.text[locale]}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="aw-map" data-testid="about-map">
          <img
            className="aw-map__img"
            src={publicUrl(ABOUT_ASSETS.worldMap)}
            alt={ABOUT_WORLD.mapAlt[locale]}
            width={1672}
            height={941}
            loading="lazy"
            decoding="async"
            draggable={false}
          />
          <nav className="aw-map__nav" aria-label={ABOUT_WORLD.mapNavLabel[locale]}>
            <ul>
              {ABOUT_WORLD.modules.map((m) => (
                <li key={m.id} style={{ '--x': `${m.x * 100}%`, '--y': `${m.y * 100}%` } as CSSProperties}>
                  <Link className="aw-pin" to={m.route} data-module={m.id} aria-label={`${m.name} — ${m.label[locale]}`}>
                    <strong>{m.name}</strong>
                    <span>{m.label[locale]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </section>
  );
}
