import { publicUrl } from '../../utils/publicUrl';

const ROOT = '/assets/green-learn' as const;

/**
 * Green Learn artwork (GreenLearn-FinalDesignKit, SHA-256 verified against its manifest).
 * AI-made storybook art that only illustrates a topic — not evidence, not a sorting guide.
 * Native sizes are kept: do not render these larger than `width` × `height` below.
 */
export const LEARN_ASSETS = {
  hero: publicUrl(`${ROOT}/background/living-library-hero.webp`),
  mascots: {
    brainieReading: publicUrl(`${ROOT}/mascots/brainie-reading.webp`),
    rootieNotepad: publicUrl(`${ROOT}/mascots/rootie-notepad.webp`),
    brainieThinking: publicUrl(`${ROOT}/mascots/brainie-thinking.webp`),
    rootieIdea: publicUrl(`${ROOT}/mascots/rootie-idea.webp`),
    /** Shared with Green Quest (byte-identical to the kit's excited poses). */
    brainieExcited: publicUrl('/assets/green-quest/mascots/brainie-excited.webp'),
    rootieExcited: publicUrl('/assets/green-quest/mascots/rootie-excited.webp'),
  },
  quiz: {
    intro: publicUrl(`${ROOT}/quiz/quiz-intro.webp`),
    success: publicUrl(`${ROOT}/quiz/quiz-success.webp`),
    retry: publicUrl(`${ROOT}/quiz/quiz-retry.webp`),
  },
} as const;

export interface LearnImage {
  readonly src: string;
  readonly width: number;
  readonly height: number;
}

export interface LearnTopicArt extends LearnImage {
  /** Small copy for the five topic cards (down-scaled from the original, never upscaled). */
  readonly thumb: LearnImage;
}

const thumb = (id: string): LearnImage => ({ src: publicUrl(`${ROOT}/topics/thumbs/${id}.webp`), width: 480, height: 359 });

/** Mapped by topic id, never by array position. The full artwork is kept for the detail panel. */
export const LEARN_TOPIC_ART: Readonly<Record<string, LearnTopicArt>> = {
  'learn-consumption': { src: publicUrl(`${ROOT}/topics/learn-consumption.webp`), width: 718, height: 537, thumb: thumb('learn-consumption') },
  'learn-water': { src: publicUrl(`${ROOT}/topics/learn-water.webp`), width: 718, height: 537, thumb: thumb('learn-water') },
  'learn-energy': { src: publicUrl(`${ROOT}/topics/learn-energy.webp`), width: 718, height: 537, thumb: thumb('learn-energy') },
  'learn-waste': { src: publicUrl(`${ROOT}/topics/learn-waste.webp`), width: 718, height: 537, thumb: thumb('learn-waste') },
  // Native 274x188 is already close to the card size: the same file serves both.
  'learn-green-spaces': {
    src: publicUrl(`${ROOT}/topics/learn-green-spaces.webp`),
    width: 274,
    height: 188,
    thumb: { src: publicUrl(`${ROOT}/topics/learn-green-spaces.webp`), width: 274, height: 188 },
  },
};
