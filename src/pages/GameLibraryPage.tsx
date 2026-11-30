import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { GameLibraryCard } from '../components/games/GameLibraryCard';
import { GreenPlayEnvironment } from '../components/games/GreenPlayEnvironment';
import {
  getGreenPlayLibraryCards,
  getGreenPlayLibraryIntro,
} from '../data/greenPlayLibrary';
import { useI18n } from '../i18n/I18nContext';
import { getBreadcrumbsUiCopy } from '../i18n/siteCopy';
import { OQV2_MODE } from '../utils/featureFlags';
import '../styles/green-play-library.css';

/**
 * BR-T047 — Green Play "The Play Garden": compact intro and two equal game cards.
 * Shared header/footer come from AppLayout; only this route's main content changes.
 */
export function GameLibraryPage() {
  const { locale } = useI18n();
  const crumbs = getBreadcrumbsUiCopy(locale);
  const intro = getGreenPlayLibraryIntro(locale);
  const cards = getGreenPlayLibraryCards(locale, OQV2_MODE);

  return (
    <div className="gpl-page">
      <div className="gpl-stage">
        <GreenPlayEnvironment />

        <div className="gpl-content">
          <div className="gpl-breadcrumbs">
            <Breadcrumbs
              items={[
                { label: crumbs.homeLabel, to: '/' },
                { label: 'Green Play' },
              ]}
            />
          </div>

          <header className="gpl-intro">
            <p className="gpl-intro__eyebrow">{intro.eyebrow}</p>
            <h1 className="gpl-intro__title">{intro.title}</h1>
            <p className="gpl-intro__text">{intro.intro}</p>
          </header>

          <section className="gpl-library" aria-label={intro.libraryLabel}>
            {cards.map((card) => (
              <GameLibraryCard key={card.id} card={card} />
            ))}
          </section>
        </div>
      </div>
    </div>
  );
}
