import { useLayoutEffect, useRef } from 'react';
import type { Locale } from '../../i18n/I18nContext';
import { publicUrl } from '../../utils/publicUrl';
import { CARD_ART_SLOTS } from './truthOrDareCardArt';
import type { CardSide } from './truthOrDareData';

interface TruthOrDareFrontFaceProps {
  readonly pairId: string;
  readonly side: CardSide;
  readonly text: string;
  readonly locale: Locale;
  /** Called when the prompt cannot fit its slot at the minimum readable size (a dedicated reader takes over). */
  readonly onFallbackChange: (fallback: boolean) => void;
}

export const MIN_PROMPT_PX = 14;
const MAX_PROMPT_PX = 22;

export function cardFrontArtUrl(pairId: string): string {
  return publicUrl(`/assets/truth-or-dare/v1/experience/cards/front/${pairId}.webp`);
}

/**
 * Original front artwork (both zones stay as printed) with ONLY the chosen side's text rendered in HTML
 * inside the artwork's own text slot. The unchosen zone never gets any text node.
 */
export function TruthOrDareFrontFace({
  pairId,
  side,
  text,
  locale,
  onFallbackChange,
}: TruthOrDareFrontFaceProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const lastFallback = useRef<boolean | null>(null);
  const slots = CARD_ART_SLOTS[pairId];
  const slot = slots ? slots[side] : side === 'truth' ? [4, 24] : [76, 96.8];
  const top = side === 'dare' && pairId === 'TD-18' ? Math.max(67, slot[0]) : slot[0];

  useLayoutEffect(() => {
    const box = boxRef.current;
    const span = textRef.current;
    const frame = box?.parentElement;
    if (!box || !span || !frame) return;

    const fit = () => {
      box.hidden = false;
      let fs = Math.min(MAX_PROMPT_PX, Math.max(MIN_PROMPT_PX, frame.clientHeight * 0.036));
      box.style.fontSize = `${fs}px`;
      while (span.scrollHeight > box.clientHeight + 1 && fs > MIN_PROMPT_PX) {
        fs = Math.max(MIN_PROMPT_PX, fs - 0.5);
        box.style.fontSize = `${fs}px`;
      }
      const overflow = span.scrollHeight > box.clientHeight + 1;
      box.dataset.fallback = String(overflow);
      box.hidden = overflow;
      if (lastFallback.current !== overflow) {
        lastFallback.current = overflow;
        onFallbackChange(overflow);
      }
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(frame);
    return () => {
      observer.disconnect();
      if (lastFallback.current) {
        lastFallback.current = null;
        onFallbackChange(false);
      }
    };
  }, [pairId, side, text, locale, onFallbackChange]);

  return (
    <>
      <img
        className="tod-front-art"
        src={cardFrontArtUrl(pairId)}
        alt=""
        aria-hidden="true"
        width={630}
        height={1080}
        draggable={false}
      />
      <div
        ref={boxRef}
        className={`tod-front-prompt tod-front-prompt--${side}`}
        style={{ top: `${top}%`, height: `${slot[1] - top}%` }}
        data-testid="tod-front-prompt"
        lang={locale}
      >
        <span ref={textRef}>{text}</span>
      </div>
    </>
  );
}
