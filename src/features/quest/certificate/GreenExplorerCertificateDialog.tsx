import { useCallback, useEffect, useRef, useState } from 'react';
import { QUEST_BADGES } from '../../../data/quests';
import { QUEST_ASSETS } from '../../../data/questPresentation';
import type { Locale } from '../../../i18n/I18nContext';
import { publicUrl } from '../../../utils/publicUrl';
import { useModalFocus } from '../../truthOrDare/useModalFocus';
import { CERT_COPY } from './certificateCopy';
import {
  CERT_HEIGHT,
  CERT_WIDTH,
  CertificateRenderError,
  canvasBlob,
  drawCertificate,
  ensureCertificateFonts,
  loadCertificateImages,
  makePdf,
  type CertificateAssetUrls,
  type CertificateImages,
} from './certificateRenderer';
import {
  RECIPIENT_MAX,
  certificateFilename,
  formatIssueDate,
  localIssueDate,
  validateRecipient,
  type CertificateLocale,
} from './certificatePolicy';

/** Same-origin, already-approved assets. The master artwork and seal are the only new files. */
const ASSET_URLS: CertificateAssetUrls = {
  bg: publicUrl('/assets/green-quest/certificate/explorer-master.webp'),
  seal: publicUrl('/assets/green-quest/certificate/explorer-seal.svg'),
  brand: publicUrl('/assets/aistudio/brainie_1a0fca92.webp'),
  brain: QUEST_ASSETS.mascots.brainieExcited,
  root: QUEST_ASSETS.mascots.rootieExcited,
  seed: QUEST_ASSETS.badges.seed,
  roots: QUEST_ASSETS.badges.root,
  tree: QUEST_ASSETS.badges.tree,
};

const PREVIEW_W = 1400;
const PREVIEW_H = Math.round((PREVIEW_W * CERT_HEIGHT) / CERT_WIDTH);

interface Props {
  readonly locale: Locale;
  /** Latest board eligibility (reactive, for rendering). */
  readonly eligible: boolean;
  /** Reads the latest board from a synchronously-updated ref (never a stale closure). */
  readonly getEligible: () => boolean;
  /** Quest data changed in another tab while this dialog is open. */
  readonly stale: boolean;
  readonly onClose: () => void;
  readonly restoreFocusId: string;
}

type Status = { readonly kind: 'ok' | 'error'; readonly text: string } | null;

function badgeLabels(lang: CertificateLocale): readonly [string, string, string] {
  const names = QUEST_BADGES.map((b) => b.name[lang]);
  return [names[0], names[1], names[2]];
}

export function GreenExplorerCertificateDialog({ locale, eligible, getEligible, stale, onClose, restoreFocusId }: Props) {
  const copy = CERT_COPY[locale];
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<CertificateImages | null>(null);
  const tokenRef = useRef(0);
  const mountedRef = useRef(true);
  const staleRef = useRef(stale);
  staleRef.current = stale;

  // Name lives only in component state: closing the dialog discards it. It is never stored or sent anywhere.
  const [name, setName] = useState('');
  const [certLang, setCertLang] = useState<CertificateLocale>(locale);
  const [issueDate] = useState(() => localIssueDate(new Date()));
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState<'pdf' | 'png' | null>(null);
  const [status, setStatus] = useState<Status>(null);
  const [touched, setTouched] = useState(false);
  const [fitError, setFitError] = useState(false);
  const [sans, setSans] = useState('Arial, sans-serif');

  useModalFocus(true, dialogRef, () => document.getElementById(restoreFocusId) ?? document.getElementById('gq-journey-heading'));

  useEffect(() => {
    mountedRef.current = true;
    inputRef.current?.focus({ preventScroll: true });
    setSans(getComputedStyle(document.body).fontFamily || 'Arial, sans-serif');
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      mountedRef.current = false;
      tokenRef.current += 1; // cancel any generation in flight
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  // Preload same-origin images and wait for fonts (lazy: this module is only loaded when the dialog opens).
  useEffect(() => {
    let cancelled = false;
    setLoadState('loading');
    (async () => {
      try {
        const images = await loadCertificateImages(ASSET_URLS);
        await ensureCertificateFonts(getComputedStyle(document.body).fontFamily || 'Arial', 'Nguyễn Ánh Ợ Ệ');
        if (cancelled) return;
        imagesRef.current = images;
        setLoadState('ready');
      } catch {
        if (!cancelled) setLoadState('error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const check = validateRecipient(name);

  // Changing the name or language cancels any export in flight (never download stale input).
  useEffect(() => {
    tokenRef.current += 1;
    setBusy(null);
    setStatus(null);
  }, [name, certLang]);

  // Live preview drawn by the same renderer as the export (placeholder text until a valid name is typed).
  useEffect(() => {
    const canvas = canvasRef.current;
    const images = imagesRef.current;
    if (loadState !== 'ready' || !canvas || !images) return;
    canvas.width = PREVIEW_W;
    canvas.height = PREVIEW_H;
    try {
      drawCertificate(canvas, images, {
        name: check.ok ? check.name : CERT_COPY[certLang].placeholderName,
        locale: certLang,
        dateText: formatIssueDate(issueDate, certLang),
        demo: false,
        sans,
        badgeLabels: badgeLabels(certLang),
      });
      setFitError(false);
    } catch (error) {
      setFitError(error instanceof CertificateRenderError && error.code === 'name_does_not_fit');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `check` is derived from `name`
  }, [loadState, name, certLang, issueDate, sans]);

  const locked = !eligible || stale;
  const nameError = !check.ok
    ? check.reason === 'empty' && !touched
      ? null
      : copy.nameErrors[check.reason]
    : fitError
      ? copy.nameErrors.does_not_fit
      : null;
  const codepoints = Array.from(name.normalize('NFC')).length;

  const download = useCallback(
    async (kind: 'pdf' | 'png') => {
      if (!getEligible() || staleRef.current) {
        setStatus({ kind: 'error', text: staleRef.current ? copy.stale : copy.lostEligibility });
        return;
      }
      const recipient = validateRecipient(name);
      const images = imagesRef.current;
      if (!recipient.ok || !images || fitError) {
        setTouched(true);
        inputRef.current?.focus();
        return;
      }
      const token = ++tokenRef.current;
      const snapshot = { name: recipient.name, locale: certLang, dateText: formatIssueDate(issueDate, certLang) };
      setBusy(kind);
      setStatus(null);
      const stillValid = () =>
        token === tokenRef.current && mountedRef.current && getEligible() && !staleRef.current;
      let canvas: HTMLCanvasElement | null = null;
      try {
        await ensureCertificateFonts(sans, snapshot.name);
        if (!stillValid()) return;
        canvas = document.createElement('canvas');
        canvas.width = CERT_WIDTH;
        canvas.height = CERT_HEIGHT;
        drawCertificate(canvas, images, {
          name: snapshot.name,
          locale: snapshot.locale,
          dateText: snapshot.dateText,
          demo: false,
          sans,
          badgeLabels: badgeLabels(snapshot.locale),
        });
        const blob = kind === 'pdf' ? await makePdf(canvas) : await canvasBlob(canvas, 'image/png');
        // Re-check after every await: undo/reset/close/input change must never produce a file.
        if (!stillValid()) return;
        const filename = certificateFilename(snapshot.locale, kind);
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = filename;
        anchor.rel = 'noopener';
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 30000);
        setStatus({ kind: 'ok', text: copy.done(filename) });
      } catch (error) {
        if (token === tokenRef.current && mountedRef.current) {
          if (error instanceof CertificateRenderError && error.code === 'name_does_not_fit') {
            setFitError(true);
          } else {
            setStatus({ kind: 'error', text: copy.exportError });
          }
        }
      } finally {
        if (canvas) {
          canvas.width = 0;
          canvas.height = 0;
        }
        if (token === tokenRef.current && mountedRef.current) setBusy(null);
      }
    },
    [certLang, copy, fitError, getEligible, issueDate, name, sans],
  );

  const disabled = locked || busy !== null || loadState !== 'ready';
  const langOptions: readonly CertificateLocale[] = ['vi', 'en'];

  return (
    <div
      className="gq-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="gq-modal gq-cert"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gq-cert-title"
        tabIndex={-1}
        ref={dialogRef}
        data-testid="quest-certificate-dialog"
      >
        <header className="gq-cert__header">
          <h2 className="gq-cert__title" id="gq-cert-title">
            {copy.modalTitle}
          </h2>
          <button type="button" className="gq-cert__close" aria-label={copy.close} onClick={onClose}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none" />
            </svg>
          </button>
        </header>

        <div className="gq-cert__body">
          <form
            className="gq-cert__form"
            onSubmit={(event) => {
              event.preventDefault();
              void download('pdf');
            }}
            noValidate
          >
            <label className="gq-cert__label" htmlFor="gq-cert-name">
              {copy.nameLabel}
            </label>
            <input
              id="gq-cert-name"
              ref={inputRef}
              className="gq-cert__input"
              type="text"
              autoComplete="off"
              autoCapitalize="words"
              spellCheck={false}
              value={name}
              placeholder={copy.namePlaceholder}
              aria-invalid={nameError ? true : undefined}
              aria-describedby="gq-cert-name-hint gq-cert-name-error"
              onChange={(event) => setName(event.target.value)}
              onBlur={() => setTouched(true)}
            />
            <p className="gq-cert__hint" id="gq-cert-name-hint">
              <span>{copy.nameHint}</span>
              <span aria-hidden="true" className={codepoints > RECIPIENT_MAX ? 'is-over' : undefined}>
                {codepoints}/{RECIPIENT_MAX}
              </span>
            </p>
            <p className="gq-cert__error" id="gq-cert-name-error" role="alert">
              {nameError}
            </p>

            <fieldset className="gq-cert__lang">
              <legend className="gq-cert__label">{copy.langLabel}</legend>
              <div className="gq-cert__langs">
                {langOptions.map((l) => (
                  <label key={l} className={`gq-cert__lang-opt${certLang === l ? ' is-active' : ''}`}>
                    <input
                      type="radio"
                      name="gq-cert-lang"
                      value={l}
                      checked={certLang === l}
                      onChange={() => setCertLang(l)}
                    />
                    <span>{copy.langNames[l]}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <p className="gq-cert__date">
              <span>{copy.dateLabel}</span>
              <strong>{formatIssueDate(issueDate, certLang)}</strong>
            </p>

            <div className="gq-cert__actions">
              <button
                type="button"
                className="gq-btn gq-btn--primary"
                data-testid="quest-cert-download-pdf"
                disabled={disabled}
                aria-busy={busy === 'pdf'}
                onClick={() => void download('pdf')}
              >
                {copy.downloadPdf}
              </button>
              <button
                type="button"
                className="gq-btn gq-btn--ghost"
                data-testid="quest-cert-download-png"
                disabled={disabled}
                aria-busy={busy === 'png'}
                onClick={() => void download('png')}
              >
                {copy.downloadPng}
              </button>
            </div>

            <div className="gq-cert__live" role="status" aria-live="polite">
              {busy ? copy.busy : loadState === 'loading' ? copy.loading : status?.kind === 'ok' ? status.text : ''}
            </div>
            {status?.kind === 'error' ? (
              <p className="gq-cert__error gq-cert__error--block" role="alert">
                {status.text}
              </p>
            ) : null}
            {loadState === 'error' ? (
              <div className="gq-cert__error gq-cert__error--block" role="alert">
                {copy.loadError}{' '}
                <button type="button" className="gq-btn gq-btn--ghost gq-cert__retry" onClick={() => setAttempt((n) => n + 1)}>
                  {copy.retry}
                </button>
              </div>
            ) : null}
            {stale ? (
              <div className="gq-cert__error gq-cert__error--block" role="alert">
                {copy.stale}{' '}
                <button type="button" className="gq-btn gq-btn--ghost gq-cert__retry" onClick={() => window.location.reload()}>
                  {copy.reload}
                </button>
              </div>
            ) : !eligible ? (
              <p className="gq-cert__error gq-cert__error--block" role="alert">
                {copy.lostEligibility}
              </p>
            ) : null}

          </form>

          <section className="gq-cert__preview" aria-label={copy.preview}>
            <h3 className="gq-cert__preview-title">{copy.preview}</h3>
            <div className="gq-cert__stage">
              <canvas
                ref={canvasRef}
                className="gq-cert__canvas"
                width={PREVIEW_W}
                height={PREVIEW_H}
                role="img"
                aria-label={copy.previewAlt(check.ok ? check.name : copy.placeholderName, copy.langNamesIn[certLang])}
              />
              {loadState !== 'ready' ? <div className="gq-cert__skeleton" aria-hidden="true" /> : null}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default GreenExplorerCertificateDialog;
