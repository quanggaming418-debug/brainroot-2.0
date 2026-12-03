/**
 * Test-only harness (served by the Vite dev server in E2E; never part of the production bundle).
 * Mounts the real TruthOrDareFrontFace in the real card frame so every card × side × locale can be measured.
 */
import { createRoot, type Root } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { TruthOrDareFrontFace } from '../../../src/features/truthOrDare/TruthOrDareFrontFace';
import { APPROVED_PUBLIC_CARDS } from '../../../src/features/truthOrDare/truthOrDareCards';
import type { Locale } from '../../../src/i18n/I18nContext';

let host: HTMLElement | null = null;
let root: Root | null = null;

export const cardIds = APPROVED_PUBLIC_CARDS.map((c) => c.pairId);

export async function measure(pairId: string, side: 'truth' | 'dare', locale: Locale) {
  if (!host) {
    host = document.createElement('section');
    host.className = 'tod-tabletop';
    host.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;min-height:0;background:transparent';
    host.innerHTML = '<div class="tod-flip-perspective" style="perspective:none"><div class="tod-card-3d"><div class="tod-card-face tod-card-face--front" style="transform:none" id="harness-face"></div></div></div>';
    document.body.appendChild(host);
    root = createRoot(host.querySelector('#harness-face') as HTMLElement);
  }
  const card = APPROVED_PUBLIC_CARDS.find((c) => c.pairId === pairId)!;
  const text = side === 'truth' ? card.truthText[locale] : card.dareText[locale];
  let fallback = false;
  flushSync(() => {
    root!.render(
      <TruthOrDareFrontFace pairId={pairId} side={side} text={text} locale={locale} onFallbackChange={(f) => (fallback = f)} />,
    );
  });
  const img = host.querySelector('.tod-front-art') as HTMLImageElement;
  if (!img.complete) await new Promise((r) => img.addEventListener('load', r, { once: true }));
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const box = host.querySelector('.tod-front-prompt') as HTMLElement;
  const span = box.firstElementChild as HTMLElement;
  const face = host.querySelector('#harness-face') as HTMLElement;
  const fb = box.dataset.fallback === 'true';
  const cs = getComputedStyle(box);
  const fr = face.getBoundingClientRect();
  return {
    pairId, side, locale,
    fallback: fb || fallback,
    fontPx: parseFloat(cs.fontSize),
    overflow: span.scrollHeight - box.clientHeight,
    cardW: Math.round(fr.width), cardH: Math.round(fr.height),
    ratio: +(fr.height / fr.width).toFixed(3),
    boxH: Math.round(box.clientHeight),
  };
}
