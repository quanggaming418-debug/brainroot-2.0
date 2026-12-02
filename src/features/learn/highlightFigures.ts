/**
 * Splits a sourced fact into plain / emphasised parts so the existing figure can be shown in bold
 * *inside* its own sentence (quantity, unit and scope stay together). The parts always join back to
 * the exact original text — nothing is added, removed or rewritten.
 * Only numbers that carry a unit or percent are emphasised; bare years and ratios stay plain.
 */
export interface FactPart {
  readonly text: string;
  readonly figure: boolean;
}

const FIGURE =
  /(\d+(?:[.,]\d+)*\s?(?:%|kg(?!\p{L})|W(?!\p{L})|tỷ(?!\p{L})|triệu(?:\s(?:tấn|người))?(?!\p{L})|billion(?!\p{L})|million(?:\stonnes)?(?!\p{L})))/gu;

export function splitFactFigures(text: string): FactPart[] {
  const parts: FactPart[] = [];
  let last = 0;
  for (const match of text.matchAll(FIGURE)) {
    const start = match.index ?? 0;
    if (start > last) parts.push({ text: text.slice(last, start), figure: false });
    parts.push({ text: match[0], figure: true });
    last = start + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), figure: false });
  return parts.length > 0 ? parts : [{ text, figure: false }];
}
