/**
 * BR-T047 — Artwork URLs for the Green Play library.
 *
 * The real Ô ăn quan xanh board artwork is imported from `src/` (not `public/`) on purpose:
 * it is only referenced when the V2 game is playable in this build, so an OFF build keeps
 * no V2 artwork in `dist/` (isolation contract, docs/RELEASE_PLAYBOOK.md). OFF uses a neutral
 * CSS panel instead.
 */
import boardArtUrl from '../../assets/green-play-library/o-an-quan-board.webp';
import { publicUrl } from '../../utils/publicUrl';

const ASSET_ROOT = '/assets/green-play/br-t047' as const;

/** BR-T048: dedicated Green Play community-garden landscape (1600x900). */
export const GREEN_PLAY_BACKGROUND = publicUrl('/assets/green-play/br-t048/background/green-play-community-garden.webp');

export const GREEN_PLAY_MASCOTS = {
  brainie: {
    peeking: publicUrl(`${ASSET_ROOT}/mascots/brainie-peeking.webp`),
    standing: publicUrl(`${ASSET_ROOT}/mascots/brainie-greeting.webp`),
  },
  rootie: {
    peeking: publicUrl(`${ASSET_ROOT}/mascots/rootie-peeking.webp`),
    standing: publicUrl(`${ASSET_ROOT}/mascots/rootie-greeting.webp`),
  },
} as const;

export const TRUTH_OR_DARE_ART = publicUrl('/assets/green-play/br-t048/games/truth-or-dare.webp');

declare const __OQV2_MODE__: 'off' | 'demo' | 'full' | 'dev' | undefined;

/**
 * Null in OFF builds: the board artwork must not ship when the game is not playable.
 * In OFF the `oqv2Gate` plugin (vite.config.ts) also resolves the image import to an empty
 * string, so the file is never emitted.
 */
export const OAN_QUAN_BOARD_ART: string | null =
  typeof __OQV2_MODE__ !== 'undefined' && __OQV2_MODE__ !== 'off' && boardArtUrl ? boardArtUrl : null;
