import { useCallback, useId, useRef, useState } from 'react';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { CommunityModal } from '../features/connect/CommunityModal';
import { CONNECT_UI } from '../features/connect/connectCopy';
import {
  COMMUNITIES,
  CONNECT_ASSETS,
  CONNECT_COPY,
  STORIES,
  getCommunity,
  type Community,
  type CommunityCategory,
  type Story,
} from '../features/connect/connectData';
import {
  categoryCount,
  filterCommunities,
  formatEventDate,
  groupByCategory,
  type CategoryFilter,
} from '../features/connect/connectLogic';
import { ArrowUpRightIcon } from '../features/connect/ConnectIcons';
import { ConnectPhotoFrame } from '../features/connect/ConnectPhotoFrame';
import { useI18n, type Locale } from '../i18n/I18nContext';
import '../styles/green-connect.css';

const FILTERS: readonly CategoryFilter[] = ['all', 'club', 'organization', 'network'];

function CommunityCard({ community, locale, onOpen }: { community: Community; locale: Locale; onOpen: (c: Community, el: HTMLElement) => void }) {
  const ui = CONNECT_UI[locale];
  return (
    <button
      type="button"
      className="gc-card"
      data-testid={`connect-card-${community.id}`}
      aria-haspopup="dialog"
      aria-label={`${ui.viewDetails}: ${community.name[locale]}`}
      onClick={(event) => onOpen(community, event.currentTarget)}
    >
      <ConnectPhotoFrame photoId={community.imageId} locale={locale} category={community.category} />
      <span className="gc-card__body">
        <span className="gc-card__location">{community.location[locale]}</span>
        <span className="gc-card__title">{community.name[locale]}</span>
        <span className="gc-card__desc">{community.description[locale]}</span>
        <span className="gc-card__foot">
          <span className="gc-card__tags">{community.tags[locale].join(' · ')}</span>
          <span className="gc-card__arrow" aria-hidden="true">
            <ArrowUpRightIcon size={17} />
          </span>
        </span>
      </span>
    </button>
  );
}

function StoryCard({ story, locale, featured }: { story: Story; locale: Locale; featured: boolean }) {
  const ui = CONNECT_UI[locale];
  const community = getCommunity(story.communityId);
  const category: CommunityCategory = community?.category ?? 'organization';
  return (
    <article className={`gc-story${featured ? ' gc-story--featured' : ''}`} data-testid={`connect-story-${story.id}`}>
      <ConnectPhotoFrame photoId={story.imageId} locale={locale} category={category} />
      <div className="gc-story__body">
        <p className="gc-story__meta">
          {community?.name[locale]} ·{' '}
          <time dateTime={story.eventDate} title={ui.storyDateLabel}>
            {formatEventDate(story.eventDate, locale)}
          </time>
        </p>
        <h3 className="gc-story__title">{story.title[locale]}</h3>
        <p className="gc-story__summary">{story.summary[locale]}</p>
        <a className="gc-story__link" href={story.sourceUrl} target="_blank" rel="noopener noreferrer">
          {ui.readSource} <ArrowUpRightIcon size={14} />
          <span className="gc-sr"> ({ui.externalNote})</span>
        </a>
      </div>
    </article>
  );
}

export function GreenConnectPage() {
  const { locale } = useI18n();
  const ui = CONNECT_UI[locale];
  const copy = CONNECT_COPY;
  const searchId = useId();
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Community | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const visible = filterCommunities(COMMUNITIES, filter, query);
  const groups = groupByCategory(visible);
  const [featuredStory, ...sideStories] = [...STORIES].sort((a, b) => Number(b.featured) - Number(a.featured));

  const openCommunity = useCallback((community: Community, opener: HTMLElement) => {
    openerRef.current = opener;
    setSelected(community);
  }, []);

  const closeCommunity = useCallback(() => {
    setSelected(null);
    // The dialog unmounts with the state change; hand focus back to the card that opened it.
    requestAnimationFrame(() => {
      const opener = openerRef.current;
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    });
  }, []);

  const resetFilters = () => {
    setQuery('');
    setFilter('all');
  };

  return (
    <div className="gc-page">
      <section className="gc-hero" aria-labelledby="connect-page-title">
        <img className="gc-hero__bg" src={CONNECT_ASSETS.hero} alt="" aria-hidden="true" width={1672} height={941} fetchPriority="high" />
        <span className="gc-hero__scrim" aria-hidden="true" />
        <div className="gc-hero__crumbs">
          <Breadcrumbs items={[{ label: ui.breadcrumbHome, to: '/' }, { label: 'Green Connect' }]} />
        </div>
        <div className="gc-hero__inner">
          <div className="gc-hero__copy">
            <h1 className="gc-hero__title" id="connect-page-title">
              {copy.hero.title}
            </h1>
            <p className="gc-hero__subtitle">{copy.hero.subtitle[locale]}</p>
          </div>
          <div className="gc-hero__decor" aria-hidden="true">
            <img className="gc-hero__brainie" src={CONNECT_ASSETS.brainie} alt="" width={384} height={384} />
            <img className="gc-hero__rootie" src={CONNECT_ASSETS.rootie} alt="" width={384} height={384} />
          </div>
        </div>
      </section>

      <div className="gc-body">
        <section className="gc-directory" id="directory" aria-labelledby="gc-directory-title">
          <div className="gc-directory__head">
            <div>
              <p className="gc-label">{ui.directoryEyebrow}</p>
              <h2 className="gc-h2" id="gc-directory-title">
                {copy.directoryTitle[locale]}
              </h2>
              {/* Not shown on screen; kept as a polite live region so screen readers hear how many results a search or filter left. */}
              <p className="gc-sr" role="status" data-testid="connect-count">
                {ui.count(visible.length, COMMUNITIES.length, groups.length)}
              </p>
            </div>
            <div className="gc-controls">
              <label className="gc-sr" htmlFor={searchId}>
                {ui.searchLabel}
              </label>
              <input
                id={searchId}
                className="gc-search"
                type="search"
                value={query}
                placeholder={copy.search[locale]}
                autoComplete="off"
                data-testid="connect-search"
                onChange={(event) => setQuery(event.target.value)}
              />
              <div className="gc-filters" role="group" aria-label={ui.filterLabel}>
                {FILTERS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    className="gc-filter"
                    aria-pressed={filter === value}
                    data-testid={`connect-filter-${value}`}
                    onClick={() => setFilter(value)}
                  >
                    {ui.filters[value]} · {categoryCount(COMMUNITIES, value)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {groups.length === 0 ? (
            <div className="gc-empty" data-testid="connect-empty">
              <p>{copy.noResults[locale]}</p>
              <button type="button" className="gc-btn gc-btn--ghost" onClick={resetFilters}>
                {ui.clearSearch}
              </button>
            </div>
          ) : (
            groups.map((group) => {
              const groupCopy = copy.groups.find((g) => g.id === group.id);
              const headingId = `gc-group-${group.id}`;
              return (
                <section key={group.id} className={`gc-group gc-group--${group.id}`} aria-labelledby={headingId} data-testid={`connect-group-${group.id}`}>
                  <h3 className="gc-h3" id={headingId}>
                    {groupCopy?.title[locale]}
                  </h3>
                  <p className="gc-group__desc">{groupCopy?.description[locale]}</p>
                  <div className="gc-cards">
                    {group.items.map((community) => (
                      <CommunityCard key={community.id} community={community} locale={locale} onOpen={openCommunity} />
                    ))}
                  </div>
                </section>
              );
            })
          )}
          <p className="gc-note">{copy.disclaimer[locale]}</p>
        </section>

        <section className="gc-stories" id="stories" aria-labelledby="gc-stories-title">
          <p className="gc-label">{ui.storiesEyebrow}</p>
          <h2 className="gc-h2" id="gc-stories-title">
            {copy.storiesTitle[locale]}
          </h2>
          <p className="gc-lead">{ui.storiesIntro}</p>
          <div className="gc-stories__grid">
            <StoryCard story={featuredStory} locale={locale} featured />
            <div className="gc-stories__side">
              {sideStories.map((story) => (
                <StoryCard key={story.id} story={story} locale={locale} featured={false} />
              ))}
            </div>
          </div>
        </section>
      </div>

      {selected ? <CommunityModal community={selected} locale={locale} onClose={closeCommunity} /> : null}
    </div>
  );
}
