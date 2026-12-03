/**
 * Green Explorer certificate — canvas renderer and exporters (typed port of the approved Phase 2 reference).
 * No DOM selectors, no storage, no network upload. The caller owns eligibility, input validation,
 * async cancellation and the download gesture.
 */
import type { CertificateLocale } from './certificatePolicy';
import { RECIPIENT_MAX } from './certificatePolicy';

export const CERT_WIDTH = 3508;
export const CERT_HEIGHT = 2480;
/** Layout coordinate system of the approved master artwork. */
const W = 1491;
const H = 1055;

export type CertificateAssetKey = 'bg' | 'brand' | 'brain' | 'root' | 'seed' | 'roots' | 'tree' | 'seal';
export type CertificateImages = Readonly<Record<CertificateAssetKey, HTMLImageElement>>;
export type CertificateAssetUrls = Readonly<Record<CertificateAssetKey, string>>;

const ASSET_KEYS: readonly CertificateAssetKey[] = ['bg', 'brand', 'brain', 'root', 'seed', 'roots', 'tree', 'seal'];

export class CertificateRenderError extends Error {
  readonly code: 'name_does_not_fit' | 'invalid_input' | 'canvas_unavailable' | 'export_failed';
  constructor(code: CertificateRenderError['code'], message: string) {
    super(message);
    this.name = 'CertificateRenderError';
    this.code = code;
  }
}

/** Same-origin images only; rejects (so the UI can offer a retry) if any asset is missing or undecodable. */
export async function loadCertificateImages(urls: CertificateAssetUrls): Promise<CertificateImages> {
  const entries = await Promise.all(
    ASSET_KEYS.map(
      (key) =>
        new Promise<[CertificateAssetKey, HTMLImageElement]>((resolve, reject) => {
          const src = urls[key];
          if (!src) {
            reject(new Error(`Missing asset: ${key}`));
            return;
          }
          const image = new Image();
          image.onload = () => resolve([key, image]);
          image.onerror = () => reject(new Error(`Failed asset: ${key}`));
          image.src = src;
        }),
    ),
  );
  return Object.fromEntries(entries) as CertificateImages;
}

// Georgia lacks some precomposed Vietnamese capitals (e.g. Ấ renders as A + loose accent), so lead with fonts that have full coverage.
export const SERIF_STACK = "'Noto Serif', 'Times New Roman', 'Liberation Serif', Times, serif";

/** Waits for the site web font and the serif fallback to be usable for the exact text drawn. */
export async function ensureCertificateFonts(sans: string, sampleText: string): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  const sample = sampleText || 'Aa';
  try {
    await Promise.all([
      document.fonts.load(`400 26px ${sans}`, sample),
      document.fonts.load(`700 26px ${sans}`, sample),
      document.fonts.load(`700 58px ${SERIF_STACK}`, sample),
      document.fonts.load(`italic 400 70px ${SERIF_STACK}`, sample),
    ]);
    await document.fonts.ready;
  } catch {
    // Font loading is best-effort: the stacks above still fall back to installed fonts.
  }
}

interface CertificateCopy {
  readonly title: string;
  readonly sub: string;
  readonly to: string;
  readonly lines: readonly [string, string];
  readonly count: string;
  readonly demo: string;
  readonly dateLabel: string;
}

const COPY: Readonly<Record<CertificateLocale, CertificateCopy>> = {
  vi: {
    title: 'GIẤY CHỨNG NHẬN',
    sub: 'HOÀN THÀNH HÀNH TRÌNH XANH',
    to: 'Trân trọng ghi nhận',
    lines: ['Đã hoàn thành 12 thử thách xanh và ghi dấu hành trình', 'xây dựng những thói quen sống xanh cùng Brainroot.'],
    count: '12/12 thử thách',
    demo: 'BẢN THỬ · KHÔNG PHẢI CHỨNG NHẬN ĐÃ CẤP',
    dateLabel: 'Ngày tạo:',
  },
  en: {
    title: 'CERTIFICATE OF COMPLETION',
    sub: 'THE GREEN JOURNEY',
    to: 'Presented to',
    lines: ['Completed all 12 green challenges and celebrated a journey', 'of learning and building greener habits with Brainroot.'],
    count: '12/12 challenges',
    demo: 'DEMO · NOT AN ISSUED CERTIFICATE',
    dateLabel: 'Created:',
  },
};

export interface DrawCertificateOptions {
  readonly name: string;
  readonly locale: CertificateLocale;
  readonly dateText: string;
  /** Defaults to true; pass false only on the real path after the eligibility check. */
  readonly demo?: boolean;
  readonly sans: string;
  readonly serif?: string;
  /** Names for the seed / root / tree badges, in that order (from QUEST_BADGES for the certificate language). */
  readonly badgeLabels: readonly [string, string, string];
}

const FOREST = '#28523b';
const GOLD = '#86652f';
const SOFT = '#50634a';
const NAME_MAX_WIDTH = 970;
const NAME_MIN_SIZE = 18;

export function drawCertificate(canvas: HTMLCanvasElement, images: CertificateImages, options: DrawCertificateOptions): void {
  const { name, locale, dateText, demo = true, sans, serif = SERIF_STACK, badgeLabels } = options;
  if (locale !== 'vi' && locale !== 'en') throw new CertificateRenderError('invalid_input', 'Invalid locale');
  if (!name.trim() || Array.from(name).length > RECIPIENT_MAX || /[\p{Cc}\p{Cf}]/u.test(name)) {
    throw new CertificateRenderError('invalid_input', 'Invalid name');
  }
  if (!dateText.trim()) throw new CertificateRenderError('invalid_input', 'Invalid date');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new CertificateRenderError('canvas_unavailable', 'Canvas unavailable');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const c = COPY[locale];
  const setFont = (size: number, style: string, family: string) => {
    ctx.font = `${style} ${size}px ${family}`;
  };
  const width = (size: number, style: string, family: string, t: string) => {
    setFont(size, style, family);
    return ctx.measureText(t).width;
  };
  /** Draws centred text shrunk to `max` width; returns the final size. */
  const text = (t: string, x: number, y: number, size: number, color = FOREST, style = '400', family = sans, max = 1100) => {
    let s = size;
    setFont(s, style, family);
    while (ctx.measureText(t).width > max && s > 8) {
      s -= 1;
      setFont(s, style, family);
    }
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t, x, y);
    return s;
  };
  const image = (key: CertificateAssetKey, x: number, y: number, w: number, h: number) => {
    const a = images[key];
    const r = Math.min(w / a.naturalWidth, h / a.naturalHeight);
    ctx.drawImage(a, x + (w - a.naturalWidth * r) / 2, y + (h - a.naturalHeight * r) / 2, a.naturalWidth * r, a.naturalHeight * r);
  };
  const rule = (x1: number, y: number, x2: number, color: string) => {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
  };
  /** Largest size in [min, start] at which `t` fits, or null. */
  const fit = (t: string, start: number, min: number): number | null => {
    for (let s = start; s >= min; s -= 1) {
      if (width(s, 'italic 400', serif, t) <= NAME_MAX_WIDTH) return s;
    }
    return null;
  };

  const drawName = () => {
    const single = fit(name, 70, 43);
    if (single !== null) {
      text(name, 745.5, 475, single, GOLD, 'italic 400', serif, NAME_MAX_WIDTH);
      return;
    }
    // Two balanced lines when the name has spaces (max two lines), otherwise shrink one line.
    const words = name.split(' ');
    let best: { a: string; b: string; score: number } | null = null;
    setFont(43, 'italic 400', serif);
    for (let i = 1; i < words.length; i += 1) {
      const a = words.slice(0, i).join(' ');
      const b = words.slice(i).join(' ');
      const score = Math.max(ctx.measureText(a).width, ctx.measureText(b).width);
      if (!best || score < best.score) best = { a, b, score };
    }
    if (best) {
      const sa = fit(best.a, 43, NAME_MIN_SIZE);
      const sb = fit(best.b, 43, NAME_MIN_SIZE);
      if (sa === null || sb === null) throw new CertificateRenderError('name_does_not_fit', 'Name does not fit');
      const s = Math.min(sa, sb);
      text(best.a, 745.5, 449, s, GOLD, 'italic 400', serif, NAME_MAX_WIDTH);
      text(best.b, 745.5, 492, s, GOLD, 'italic 400', serif, NAME_MAX_WIDTH);
      return;
    }
    const s = fit(name, 43, NAME_MIN_SIZE);
    if (s === null) throw new CertificateRenderError('name_does_not_fit', 'Name does not fit');
    text(name, 745.5, 475, s, GOLD, 'italic 400', serif, NAME_MAX_WIDTH);
  };

  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(images.bg, 0, 0, W, H);
  image('brand', 593, 146, 57, 57);
  text('brainroot', 759, 168, 40, FOREST, '700');
  text('G R E E N  Q U E S T  ·  T H E  G R E E N  J O U R N E Y', 745.5, 222, 14, SOFT, '700');
  text(c.title, 745.5, 290, 58, FOREST, '700', serif, 1060);
  text(c.sub, 745.5, 349, 25, GOLD, '700');
  text(c.to, 745.5, 401, 26, SOFT);
  drawName();
  rule(375, 523, 1116, '#b49a5e');
  c.lines.forEach((line, i) => text(line, 745.5, 562 + i * 35, 26, SOFT, '400', sans, 1060));
  (['seed', 'roots', 'tree'] as const).forEach((key, i) => {
    const x = 575 + i * 170;
    image(key, x - 53, 635, 106, 106);
    text(badgeLabels[i], x, 758, 19, FOREST, '700', sans, 160);
  });
  image('brain', 115, 735, 165, 165);
  image('root', 1211, 735, 165, 165);
  ctx.beginPath();
  ctx.roundRect(327, 801, 837, 166, 15);
  ctx.fillStyle = '#f9f1d9';
  ctx.fill();
  ctx.strokeStyle = '#b69a59';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  image('seal', 350, 823, 112, 117);
  text('G R E E N  E X P L O R E R', 774, 855, 28, FOREST, '700');
  text(`${c.count}  ·  ${c.dateLabel} ${dateText}`, 774, 905, 22, SOFT, '700');
  if (demo) text(c.demo, 774, 943, 12, GOLD, '700', sans, 700);
}

export function canvasBlob(canvas: HTMLCanvasElement, type: 'image/png' | 'image/jpeg', quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new CertificateRenderError('export_failed', 'Canvas export failed'))),
      type,
      quality,
    );
  });
}

/** PDF 1.4, one A4-landscape page (297×210 mm) holding the raster canvas as a JPEG (q=.96). No library, offsets counted. */
export async function makePdf(canvas: HTMLCanvasElement): Promise<Blob> {
  const jpg = new Uint8Array(await (await canvasBlob(canvas, 'image/jpeg', 0.96)).arrayBuffer());
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let length = 0;
  const add = (part: string | Uint8Array) => {
    const bytes = typeof part === 'string' ? encoder.encode(part) : part;
    chunks.push(bytes);
    length += bytes.length;
  };
  const obj = (index: number, body: string) => {
    offsets[index] = length;
    add(`${index} 0 obj\n`);
    add(body);
    add('\nendobj\n');
  };
  const w = (297 * 72) / 25.4;
  const h = (210 * 72) / 25.4;
  add('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w.toFixed(5)} ${h.toFixed(5)}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  offsets[4] = length;
  add(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`);
  add(jpg);
  add('\nendstream\nendobj\n');
  const content = `q\n${w.toFixed(5)} 0 0 ${h.toFixed(5)} 0 0 cm\n/Im0 Do\nQ\n`;
  obj(5, `<< /Length ${encoder.encode(content).length} >>\nstream\n${content}endstream`);
  const start = length;
  add('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i += 1) add(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  add(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(chunks as BlobPart[], { type: 'application/pdf' });
}
