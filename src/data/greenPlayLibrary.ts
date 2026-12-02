/**
 * BR-T047 — Green Play "The Play Garden" library (`/games`).
 *
 * Data-driven copy for the two equal game cards. Text comes from the approved
 * DesignKit `04-implementation/I18N_CONTENT.json` (VI/EN). Edition labels follow
 * the build mode of Ô ăn quan xanh V2 (docs/RELEASE_PLAYBOOK.md):
 *   - full → "100 thẻ" (the FULL build only succeeds with the verified 100-card deck)
 *   - demo / dev → sample-card label, never "100 thẻ"
 *   - off → no playable claim: CTA goes to the detail page with "Khám phá trò chơi"
 *
 * Pure module (no React, no asset imports) so it can be unit-tested.
 */
import type { Locale } from '../i18n/I18nContext';

export type GreenPlayBuildMode = 'off' | 'demo' | 'full' | 'dev';
export type GreenPlayGameId = 'truth-or-dare' | 'o-an-quan-xanh';

export interface GreenPlayLibraryIntro {
  readonly eyebrow: string;
  readonly title: string;
  readonly intro: string;
  readonly libraryLabel: string;
}

export interface GreenPlayLibraryCard {
  readonly id: GreenPlayGameId;
  readonly title: string;
  readonly description: string;
  /** Null when no edition claim may be shown (OFF build). */
  readonly edition: string | null;
  /** Real gameplay artwork is only shown when the game itself is playable in this build. */
  readonly artwork: 'deck' | 'board' | 'neutral';
  /** Localized description of the artwork; empty string means decorative. */
  readonly artworkAlt: string;
  readonly mascot: 'brainie' | 'rootie';
  readonly cta: {
    readonly label: string;
    readonly to: string;
    readonly accessibleName: string;
  };
}

interface LocaleCopy {
  readonly eyebrow: string;
  readonly title: string;
  readonly intro: string;
  readonly libraryLabel: string;
  readonly play: string;
  readonly truthOrDare: { title: string; description: string; edition: string; alt: string };
  readonly oanQuan: {
    title: string;
    description: string;
    edition: string;
    demoEdition: string;
    offLabel: string;
    alt: string;
  };
}

const COPY: Record<Locale, LocaleCopy> = {
  vi: {
    eyebrow: 'THƯ VIỆN TRÒ CHƠI GIÁO DỤC',
    title: 'Green Play',
    intro:
      'Khám phá các trò chơi giáo dục của Brainroot, vừa chơi, vừa học và rèn luyện kỹ năng xanh.',
    libraryLabel: 'Hai trò chơi giáo dục của Brainroot',
    play: 'Chơi ngay',
    truthOrDare: {
      title: 'Brainroot – Truth or Dare',
      description:
        'Chọn Truth để mở ra những cuộc trò chuyện, hay Dare để thử thách bản thân. Cùng bạn bè biến hiểu biết xanh thành hành động.',
      edition: 'Bản chơi thử · 20/63 thẻ',
      alt: 'Bộ thẻ Truth or Dare giữa hai linh vật Brainie và Rootie',
    },
    oanQuan: {
      title: 'Brainroot – Ô ăn quan xanh',
      description:
        'Tính toán từng nước đi, rải hạt, ăn quân và vượt qua thử thách môi trường trong phiên bản mới của trò chơi dân gian Việt Nam.',
      edition: 'Bản chơi thử · 100 thẻ',
      demoEdition: 'Bản chơi thử · Thẻ mẫu',
      offLabel: 'Khám phá trò chơi',
      alt: 'Bàn chơi Ô ăn quan xanh với 10 Ô Dân và 2 Ô Quan',
    },
  },
  en: {
    eyebrow: 'EDUCATIONAL GAME LIBRARY',
    title: 'Green Play',
    intro:
      'Explore Brainroot’s educational games and build green skills through play and discovery.',
    libraryLabel: 'Two Brainroot educational games',
    play: 'Play now',
    truthOrDare: {
      title: 'Brainroot – Truth or Dare',
      description:
        'Choose Truth to spark a conversation, or Dare to challenge yourself. Turn green knowledge into action with your friends.',
      edition: 'Playtest · 20/63 cards',
      alt: 'The Truth or Dare card deck between the Brainie and Rootie mascots',
    },
    oanQuan: {
      title: 'Brainroot – Green Ô ăn quan',
      description:
        'Plan your moves, sow and capture seeds, and take on environmental challenges in a fresh take on a traditional Vietnamese game.',
      edition: 'Playtest · 100 cards',
      demoEdition: 'Playtest · Sample cards',
      offLabel: 'Explore game',
      // The board artwork keeps the Vietnamese labels of the real game screen.
      alt: 'Green Ô ăn quan board with 10 citizen pits and 2 mandarin pits (board labels in Vietnamese)',
    },
  },
};

export const TRUTH_OR_DARE_PLAY_ROUTE = '/games/fact-act/play';
export const OAN_QUAN_PLAY_ROUTE = '/games/o-an-quan-xanh/play';
/** Without the playable build there is no Ô ăn quan page; the card falls back to the library itself. */
export const OAN_QUAN_FALLBACK_ROUTE = '/games';

export function getGreenPlayLibraryIntro(locale: Locale): GreenPlayLibraryIntro {
  const c = COPY[locale];
  return { eyebrow: c.eyebrow, title: c.title, intro: c.intro, libraryLabel: c.libraryLabel };
}

export function getGreenPlayLibraryCards(
  locale: Locale,
  mode: GreenPlayBuildMode,
): readonly GreenPlayLibraryCard[] {
  const c = COPY[locale];
  const oqPlayable = mode !== 'off';
  const oqEdition = mode === 'full' ? c.oanQuan.edition : oqPlayable ? c.oanQuan.demoEdition : null;
  const oqCtaLabel = oqPlayable ? c.play : c.oanQuan.offLabel;

  return [
    {
      id: 'truth-or-dare',
      title: c.truthOrDare.title,
      description: c.truthOrDare.description,
      edition: c.truthOrDare.edition,
      artwork: 'deck',
      artworkAlt: c.truthOrDare.alt,
      mascot: 'brainie',
      cta: {
        label: c.play,
        to: TRUTH_OR_DARE_PLAY_ROUTE,
        accessibleName: `${c.play} – ${c.truthOrDare.title}`,
      },
    },
    {
      id: 'o-an-quan-xanh',
      title: c.oanQuan.title,
      description: c.oanQuan.description,
      edition: oqEdition,
      artwork: oqPlayable ? 'board' : 'neutral',
      artworkAlt: oqPlayable ? c.oanQuan.alt : '',
      mascot: 'rootie',
      cta: {
        label: oqCtaLabel,
        to: oqPlayable ? OAN_QUAN_PLAY_ROUTE : OAN_QUAN_FALLBACK_ROUTE,
        accessibleName: `${oqCtaLabel} – ${c.oanQuan.title}`,
      },
    },
  ];
}
