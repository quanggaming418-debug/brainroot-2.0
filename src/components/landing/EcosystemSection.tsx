import { Link } from 'react-router-dom';
import { HOME_GATEWAYS, HOME_GATEWAYS_SECTION } from '../../data/homeSections';
import { useI18n } from '../../i18n/I18nContext';
import { publicUrl } from '../../utils/publicUrl';

/** Homepage section 02 — Four Gateways (#worlds): four equal storybook scenes, each one a single Link. */
export function EcosystemSection() {
  const { locale } = useI18n();
  const s = HOME_GATEWAYS_SECTION;
  return (
    <section className="home-gateways" id={s.id} tabIndex={-1} aria-labelledby="worlds-heading">
      <div className="home-gateways__inner">
        <header className="home-gateways__heading">
          <p className="home-gateways__eyebrow">{s.overline[locale]}</p>
          <h2 className="home-gateways__title" id="worlds-heading">
            {s.heading[locale]}
          </h2>
          <p className="home-gateways__summary">{s.summary[locale]}</p>
        </header>
        <div className="home-gateways__grid">
          {HOME_GATEWAYS.map((g) => (
            <Link key={g.id} className="home-gateway" to={g.route} id={g.id} data-gateway={g.id}>
              <img className="home-gateway__scene" src={publicUrl(g.image)} alt="" width={g.width} height={g.height} loading="lazy" decoding="async" draggable={false} />
              <span className="home-gateway__scrim" aria-hidden="true" />
              <span className="home-gateway__copy">
                <span className="home-gateway__title">{g.name}</span>
                <span className="home-gateway__desc">{g.description[locale]}</span>
              </span>
              <span className="home-gateway__arrow" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" focusable="false">
                  <path d="M7 17 17 7M8 7h9v9" />
                </svg>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
