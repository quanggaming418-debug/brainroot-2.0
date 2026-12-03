import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { getFactsForTopic } from '../../data/learnFacts';
import type { Locale } from '../../i18n/I18nContext';
import { getGreenLearnCopy } from '../../i18n/siteCopy';
import { LEARN_TOPIC_ART } from './learnAssets';
import { LEARN_COPY } from './learnCopy';
import { CheckIcon, ExternalIcon, LightbulbIcon, ReflectIcon, SchoolIcon, SproutIcon } from './LearnIcons';
import { splitFactFigures } from './highlightFigures';
import {
  isTopicRead,
  setActiveTopic,
  setTopicRead,
  stepTopicIndex,
  tabKeyTarget,
  type LearnProgress,
} from './learnProgress';

interface LearnExplorerProps {
  readonly locale: Locale;
  readonly progress: LearnProgress;
  readonly onChange: (next: LearnProgress) => void;
  /** Bump `seq` to bring a topic's top into view and focus its title (used by the journey and quiz review links). */
  readonly focusRequest?: { readonly id: string; readonly seq: number } | null;
  /** Shown above the open topic when the visitor came from the quiz result; the quiz round itself is untouched. */
  readonly quizReturn?: { readonly label: string; readonly onClick: () => void } | null;
}

export function LearnExplorer({ locale, progress, onChange, focusRequest, quizReturn }: LearnExplorerProps) {
  const copy = getGreenLearnCopy(locale);
  const ui = LEARN_COPY[locale];
  const topics = copy.topics;
  const total = topics.length;
  const activeIndex = Math.max(0, topics.findIndex((t) => t.id === progress.active));

  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const titleRefs = useRef<(HTMLHeadingElement | null)[]>([]);
  const stageRef = useRef<HTMLDivElement>(null);
  /** Set by Previous/Next only: after the new topic renders, bring its top into view and focus its title. */
  const jumpToTop = useRef(false);
  const [announce, setAnnounce] = useState('');

  useEffect(() => {
    if (!jumpToTop.current) return;
    jumpToTop.current = false;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    stageRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    titleRefs.current[activeIndex]?.focus({ preventScroll: true });
  }, [activeIndex]);

  const lastSeq = useRef(0);
  useEffect(() => {
    if (!focusRequest || focusRequest.seq === lastSeq.current) return;
    lastSeq.current = focusRequest.seq;
    const index = topics.findIndex((t) => t.id === focusRequest.id);
    if (index < 0) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    stageRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    titleRefs.current[index]?.focus({ preventScroll: true });
  }, [focusRequest, topics]);

  const select = (index: number) => onChange(setActiveTopic(progress, topics[index].id));

  const step = (delta: 1 | -1) => {
    jumpToTop.current = true;
    select(stepTopicIndex(activeIndex, delta, total));
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const focused = tabRefs.current.findIndex((t) => t === document.activeElement);
    const target = tabKeyTarget(event.key, focused >= 0 ? focused : activeIndex, total);
    if (target === null) return;
    event.preventDefault();
    select(target); // automatic activation; focus follows without scrolling the page
    tabRefs.current[target]?.focus({ preventScroll: true });
  };

  const toggleRead = (index: number) => {
    const topic = topics[index];
    const nowRead = !isTopicRead(progress, topic.id);
    const next = setTopicRead(progress, topic.id, nowRead);
    onChange(next);
    setAnnounce(
      (nowRead ? ui.panel.announceRead : ui.panel.announceUnread)(topic.topicTitle, next.read.length, total),
    );
  };

  return (
    <section className="gl-topics" id="topics" tabIndex={-1} aria-labelledby="gl-topics-heading">
      <div className="gl-section-head">
        <h2 className="gl-section-title" id="gl-topics-heading">
          {ui.topics.heading}
        </h2>
        <p className="gl-section-sub">{ui.topics.sub}</p>
      </div>

      <div
        className="gl-tabs"
        role="tablist"
        aria-label={ui.topics.tabsAria}
        onKeyDown={onTabKeyDown}
      >
        {topics.map((topic, index) => {
          const active = index === activeIndex;
          const read = isTopicRead(progress, topic.id);
          const art = LEARN_TOPIC_ART[topic.id];
          return (
            <button
              key={topic.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              id={`learn-tab-${topic.id}`}
              aria-selected={active}
              aria-controls={`learn-panel-${topic.id}`}
              tabIndex={active ? 0 : -1}
              className={`gl-tab${active ? ' is-active' : ''}${read ? ' is-read' : ''}`}
              data-testid={`learn-tab-${topic.id}`}
              onClick={() => select(index)}
            >
              <span className="gl-tab__art">
                <img src={art.thumb.src} alt="" width={art.thumb.width} height={art.thumb.height} decoding="async" />
              </span>
              <span className="gl-tab__label">
                <span className="gl-tab__name">{topic.topicTitle}</span>
              </span>
              <span className="gl-tab__state">
                <span className="gl-tab__no">{String(index + 1).padStart(2, '0')}</span>
                {read ? (
                  <>
                    <CheckIcon /> {ui.topics.cardRead}
                  </>
                ) : (
                  ui.topics.cardOpen
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div className="gl-stage" ref={stageRef}>
        {topics.map((topic, index) => {
          const active = index === activeIndex;
          const facts = getFactsForTopic(topic.id);
          const art = LEARN_TOPIC_ART[topic.id];
          const read = isTopicRead(progress, topic.id);
          return (
            <div
              key={topic.id}
              className="gl-panel"
              role="tabpanel"
              id={`learn-panel-${topic.id}`}
              aria-labelledby={`learn-tab-${topic.id}`}
              hidden={!active}
              data-testid={active ? 'learn-panel-active' : undefined}
            >
              {quizReturn && active ? (
                <button type="button" className="gl-return" data-testid="learn-back-to-quiz" onClick={quizReturn.onClick}>
                  ← {quizReturn.label}
                </button>
              ) : null}
              <div className="gl-panel__head">
                <div className="gl-panel__intro">
                  <p className="gl-eyebrow">{topic.shortTag}</p>
                  <h3
                    className="gl-panel__title"
                    id={`learn-title-${topic.id}`}
                    tabIndex={-1}
                    ref={(el) => {
                      titleRefs.current[index] = el;
                    }}
                  >
                    {topic.topicTitle}
                  </h3>
                  <p className="gl-panel__label">{copy.objectiveLabel}</p>
                  <p className="gl-panel__lead">{topic.learningObjective}</p>
                </div>
                <figure
                  className={`gl-panel__art${topic.id === 'learn-green-spaces' ? ' is-small' : ''}`}
                >
                  <img
                    src={art.src}
                    alt={ui.panel.illustrationAlt[topic.id] ?? ''}
                    width={art.width}
                    height={art.height}
                    loading="lazy"
                    decoding="async"
                  />
                </figure>
              </div>

              <div className="gl-blocks">
                <div className="gl-block">
                  <h4><span className="gl-block__icon"><LightbulbIcon /></span>{copy.keyConceptHeading}</h4>
                  <p>{topic.keyConcept}</p>
                </div>
                <div className="gl-block">
                  <h4><span className="gl-block__icon"><SchoolIcon /></span>{copy.campusContextHeading}</h4>
                  <p>{topic.campusContext}</p>
                </div>
                <div className="gl-block gl-block--habit">
                  <h4><span className="gl-block__icon"><SproutIcon /></span>{copy.starterHabitHeading}</h4>
                  <p>{topic.starterHabit}</p>
                </div>
                <div className="gl-block">
                  <h4><span className="gl-block__icon"><ReflectIcon /></span>{copy.reflectionHeading}</h4>
                  <p>{topic.reflectionQuestion}</p>
                </div>
              </div>

              {facts.length > 0 ? (
                <div className="gl-facts" data-testid="learn-facts">
                  <h4 className="gl-facts__heading">{ui.panel.factsHeading}</h4>
                  <ul className="gl-facts__list">
                    {facts.map((fact) => (
                      <li className="gl-fact" key={fact.id}>
                        <p className="gl-fact__text" lang={locale}>
                          {splitFactFigures(fact[locale]).map((part, i) =>
                            part.figure ? (
                              <strong className="gl-fact__figure" key={i}>
                                {part.text}
                              </strong>
                            ) : (
                              part.text
                            ),
                          )}
                        </p>
                        {fact.scopeNote ? (
                          <p className="gl-fact__scope">
                            <span>{ui.panel.scope}</span> {fact.scopeNote[locale]}
                          </p>
                        ) : null}
                        <a
                          className="gl-fact__source"
                          href={fact.source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${ui.panel.source}: ${fact.source.name}${fact.source.year ? ` (${fact.source.year})` : ''} (${ui.panel.opens})`}
                        >
                          {ui.panel.source}: {fact.source.name}
                          {fact.source.year ? ` (${fact.source.year})` : ''}
                          <ExternalIcon />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="gl-actions">
                <button type="button" className="gl-btn gl-btn--ghost" onClick={() => step(-1)}>
                  {copy.prevBtn}
                </button>
                <div className="gl-mark">
                  <button
                    type="button"
                    className={`gl-btn gl-btn--mark${read ? ' is-read' : ''}`}
                    data-testid="learn-mark-read"
                    onClick={() => toggleRead(index)}
                  >
                    {read ? <CheckIcon /> : null}
                    {read ? ui.panel.unmarkRead : ui.panel.markRead}
                  </button>
                  <span className="gl-mark__count" data-testid="learn-mark-count">
                    {ui.panel.readCount(progress.read.length, total)}
                  </span>
                </div>
                <button type="button" className="gl-btn gl-btn--primary" onClick={() => step(1)}>
                  {copy.nextBtn}
                </button>
              </div>
            </div>
          );
        })}
        <p className="gl-visually-hidden" role="status" aria-live="polite">
          {announce}
        </p>
      </div>
    </section>
  );
}
