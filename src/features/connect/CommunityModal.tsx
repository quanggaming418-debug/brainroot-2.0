import { useEffect, useRef, type KeyboardEvent } from 'react';
import type { Locale } from '../../i18n/I18nContext';
import { CONNECT_COPY, type Community } from './connectData';
import { CONNECT_UI } from './connectCopy';
import { ArrowUpRightIcon } from './ConnectIcons';
import { ConnectPhotoFrame } from './ConnectPhotoFrame';

interface CommunityModalProps {
  readonly community: Community;
  readonly locale: Locale;
  readonly onClose: () => void;
}

/** "host/path" (trimmed) so several links to the same site stay distinguishable. */
function sourceLabel(url: string): string {
  try {
    const u = new URL(url);
    const path = decodeURIComponent(u.pathname).replace(/\/+$/, '');
    const label = u.hostname.replace(/^www\./, '') + path;
    return label.length > 56 ? `${label.slice(0, 55)}…` : label;
  } catch {
    return url;
  }
}

/**
 * Native modal <dialog>: the browser provides the focus trap, inert background and Esc handling.
 * The page restores focus to the opener card (see GreenConnectPage) and this component locks page scroll while open.
 */
export function CommunityModal({ community, locale, onClose }: CommunityModalProps) {
  const ui = CONNECT_UI[locale];
  const ref = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    // Native `close` (Esc, button, backdrop) is wired here, not via JSX, so React StrictMode's mount/cleanup/mount cycle
    // in dev cannot close the dialog that it just opened.
    // A `close` event queued by StrictMode's cleanup can arrive after the dialog was re-opened; only a really closed dialog counts.
    const handleClose = () => {
      if (!dialog.open) onCloseRef.current();
    };
    dialog.addEventListener('close', handleClose);
    if (!dialog.open) dialog.showModal();
    const root = document.documentElement;
    root.classList.add('gc-scroll-lock');
    return () => {
      dialog.removeEventListener('close', handleClose);
      root.classList.remove('gc-scroll-lock');
      if (dialog.open) dialog.close();
    };
  }, []);

  /** The browser may let Tab leave a modal dialog for its own UI; keep it cycling through the dialog's controls. */
  const trapTab = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== 'Tab') return;
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'));
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    const current = document.activeElement;
    if (event.shiftKey && (current === first || !event.currentTarget.contains(current))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && current === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const title = community.name[locale];
  return (
    <dialog
      ref={ref}
      className="gc-modal"
      aria-labelledby="gc-modal-title"
      data-testid="connect-modal"
      onKeyDown={trapTab}
      onClick={(event) => {
        // The dialog box itself has no padding, so a click whose target is the <dialog> is a backdrop click.
        if (event.target === ref.current) onClose();
      }}
    >
      <div className="gc-modal__panel">
        <button type="button" className="gc-modal__close" onClick={onClose} aria-label={ui.modalClose} data-testid="connect-modal-close">
          <span aria-hidden="true">×</span>
        </button>
        <ConnectPhotoFrame photoId={community.imageId} locale={locale} category={community.category} className="gc-photo--modal" eager />
        <div className="gc-modal__body">
          <p className="gc-modal__location">
            <span>{ui.modalLocation}: </span>
            {community.location[locale]}
          </p>
          <h2 className="gc-modal__title" id="gc-modal-title">
            {title}
          </h2>
          <p className="gc-modal__lead">{community.description[locale]}</p>
          <p>{community.detail[locale]}</p>
          <ul className="gc-chips" aria-label={ui.modalTags}>
            {community.tags[locale].map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
          <a className="gc-btn" href={community.officialUrl} target="_blank" rel="noopener noreferrer" data-testid="connect-modal-official">
            {CONNECT_COPY.officialLabel[locale]} <ArrowUpRightIcon size={16} />
            <span className="gc-sr">
              {' '}
              ({ui.externalNote})
            </span>
          </a>
          <h3 className="gc-modal__sources-title">{ui.modalSources}</h3>
          <ul className="gc-sources">
            {community.sourceUrls.map((url) => (
              <li key={url}>
                <a href={url} target="_blank" rel="noopener noreferrer">
                  {sourceLabel(url)}
                  <ArrowUpRightIcon size={13} />
                  <span className="gc-sr"> ({ui.externalNote})</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </dialog>
  );
}
