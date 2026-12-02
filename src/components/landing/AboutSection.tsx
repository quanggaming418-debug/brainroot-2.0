import { Link } from 'react-router-dom';
import { HOME_GROWTH_SECTION } from '../../data/homeSections';
import { useI18n } from '../../i18n/I18nContext';
import { publicUrl } from '../../utils/publicUrl';

/** Homepage section 03 — Growth Journey (#about): the full 2:1 panorama with its copy and single /about link laid over it (a cream scrim keeps the text readable). */
export function AboutSection() {
  const { locale } = useI18n();
  const s = HOME_GROWTH_SECTION;
  return (
    <section className="home-growth" id={s.id} tabIndex={-1} aria-labelledby="about-heading">
      <div className="home-growth__scene">
        <img className="home-growth__art" src={publicUrl(s.image)} alt={s.alt[locale]} width={s.width} height={s.height} loading="lazy" decoding="async" draggable={false} />
        <div className="home-growth__intro">
          <p className="home-growth__eyebrow">{s.eyebrow[locale]}</p>
          <h2 className="home-growth__heading" id="about-heading">
            {s.heading[locale]}
          </h2>
          <p className="home-growth__mission">{s.mission[locale]}</p>
        </div>
        <p className="home-growth__link-row">
          <Link className="home-growth__link" to={s.route}>
            <span className="home-growth__link-label">{s.link[locale]}</span>
            <span aria-hidden="true">→</span>
          </Link>
        </p>
      </div>
    </section>
  );
}
