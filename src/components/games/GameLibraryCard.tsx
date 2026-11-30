import { Link } from 'react-router-dom';
import type { GreenPlayLibraryCard } from '../../data/greenPlayLibrary';
import {
  GREEN_PLAY_MASCOTS,
  OAN_QUAN_BOARD_ART,
  TRUTH_OR_DARE_ART,
} from './greenPlayLibraryArt';

interface GameLibraryCardProps {
  readonly card: GreenPlayLibraryCard;
}

function CardArtwork({ card }: GameLibraryCardProps) {
  const src =
    card.artwork === 'deck'
      ? TRUTH_OR_DARE_ART
      : card.artwork === 'board'
        ? OAN_QUAN_BOARD_ART
        : null;

  if (!src) {
    // OFF build: neutral, decorative board pattern (no V2 artwork, no playable claim).
    return (
      <div className="gpl-card__art gpl-card__art--neutral" aria-hidden="true">
        <span className="gpl-neutral-board">
          <span className="gpl-neutral-board__end" />
          <span className="gpl-neutral-board__pits">
            {Array.from({ length: 10 }, (_, index) => (
              <span className="gpl-neutral-board__pit" key={index} />
            ))}
          </span>
          <span className="gpl-neutral-board__end" />
        </span>
      </div>
    );
  }

  return (
    <div className={`gpl-card__art gpl-card__art--${card.id}`}>
      <img
        src={src}
        alt={card.artworkAlt}
        width={1200}
        height={675}
        decoding="async"
        loading="eager"
      />
    </div>
  );
}

export function GameLibraryCard({ card }: GameLibraryCardProps) {
  const headingId = `gpl-card-${card.id}`;
  const mascot = GREEN_PLAY_MASCOTS[card.mascot];

  return (
    <article className="gpl-card" aria-labelledby={headingId}>
      <span className="gpl-card__mascot" aria-hidden="true">
        <img className="gpl-card__mascot-img gpl-card__mascot-img--peeking" src={mascot.peeking} alt="" width={384} height={384} decoding="async" />
        <img className="gpl-card__mascot-img gpl-card__mascot-img--winking" src={mascot.winking} alt="" width={384} height={384} decoding="async" loading="lazy" />
      </span>

      <CardArtwork card={card} />

      <div className="gpl-card__body">
        <h2 className="gpl-card__title" id={headingId}>
          {card.title}
        </h2>
        {card.edition ? <p className="gpl-card__edition">{card.edition}</p> : null}
        <p className="gpl-card__description">{card.description}</p>
        <Link className="gpl-card__cta" to={card.cta.to} aria-label={card.cta.accessibleName}>
          <span>{card.cta.label}</span>
          <span className="gpl-card__cta-arrow" aria-hidden="true">
            →
          </span>
        </Link>
      </div>
    </article>
  );
}
