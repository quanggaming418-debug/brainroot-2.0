import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { ABOUT_ASSETS, ABOUT_HERO, ABOUT_SCENES } from '../../data/about';
import type { Locale } from '../../i18n/I18nContext';
import { getBreadcrumbsUiCopy } from '../../i18n/siteCopy';
import { publicUrl } from '../../utils/publicUrl';

/** 01 — Where it all begins: the dawn valley at its native frame; copy on the left, the old tree and the two mascots on the right. */
export function AboutOpening({ locale }: { readonly locale: Locale }) {
  const crumbs = getBreadcrumbsUiCopy(locale);
  return (
    <section className="aw-scene aw-opening" id="opening" aria-labelledby="about-page-title" data-testid="about-scene-opening">
      <img
        className="aw-opening__bg"
        src={publicUrl(ABOUT_ASSETS.heroValley)}
        alt=""
        width={1774}
        height={887}
        decoding="async"
        fetchPriority="high"
        draggable={false}
      />
      <span className="aw-opening__veil" aria-hidden="true" />
      <div className="aw-opening__crumbs">
        <Breadcrumbs items={[{ label: crumbs.homeLabel, to: '/' }, { label: ABOUT_HERO.aboutLabel[locale] }]} />
      </div>
      <div className="aw-shell aw-opening__inner">
        <div className="aw-opening__copy">
          <p className="aw-eyebrow">{ABOUT_SCENES.opening[locale]}</p>
          <h1 className="aw-opening__title" id="about-page-title">
            {ABOUT_HERO.titleLines[0]} <br />
            {ABOUT_HERO.titleLines[1]}
          </h1>
          <p className="aw-opening__subtitle">{ABOUT_HERO.subtitle[locale]}</p>
          <p className="aw-opening__lede">{ABOUT_HERO.description[locale]}</p>
        </div>
      </div>
      <div className="aw-pair aw-opening__pair" aria-hidden="true">
        <img src={publicUrl(ABOUT_ASSETS.brainie)} alt="" width={384} height={384} decoding="async" draggable={false} />
        <img src={publicUrl(ABOUT_ASSETS.rootie)} alt="" width={384} height={384} decoding="async" draggable={false} />
      </div>
    </section>
  );
}
