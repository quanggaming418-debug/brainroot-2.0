import { publicUrl } from '../../../utils/publicUrl';
import type { Locale } from '../../../i18n/I18nContext';
import { CERT_COPY } from './certificateCopy';

interface Props {
  readonly locale: Locale;
  readonly eligible: boolean;
  readonly remaining: number;
  readonly onOpen: () => void;
}

const SEAL = publicUrl('/assets/green-quest/certificate/explorer-seal.svg');

/** Compact reward row under the progress panel: locked until all 12 canonical challenges are done. */
export function GreenExplorerReward({ locale, eligible, remaining, onOpen }: Props) {
  const copy = CERT_COPY[locale];
  return (
    <div
      className={`gq-reward ${eligible ? 'is-unlocked' : 'is-locked'}`}
      data-testid="quest-certificate-reward"
    >
      <span className="gq-reward__icon" aria-hidden="true">
        {eligible ? (
          <img src={SEAL} alt="" width={40} height={42} />
        ) : (
          <svg viewBox="0 0 24 24" width="22" height="22">
            <path
              d="M7 10V8a5 5 0 0110 0v2M6 10h12a1 1 0 011 1v8a1 1 0 01-1 1H6a1 1 0 01-1-1v-8a1 1 0 011-1z"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </span>
      <div className="gq-reward__text">
        <strong>{copy.rewardTitle}</strong>
        <span>{eligible ? copy.unlocked : copy.locked(remaining)}</span>
      </div>
      {eligible ? (
        <button type="button" id="gq-cert-cta" className="gq-btn gq-btn--primary gq-reward__cta" onClick={onOpen}>
          {copy.cta}
        </button>
      ) : null}
    </div>
  );
}
