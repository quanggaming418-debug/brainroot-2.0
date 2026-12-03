/** Small shared line icons for Green Learn (decorative: every icon is aria-hidden). */
const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false as const,
};

export function CheckIcon({ size = 14 }: { readonly size?: number }) {
  return (
    <svg {...base} strokeWidth={2.8} width={size} height={size}>
      <path d="M5 12.5l4.2 4.2L19 7" />
    </svg>
  );
}

export function CrossIcon({ size = 15 }: { readonly size?: number }) {
  return (
    <svg {...base} strokeWidth={2.8} width={size} height={size}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function ExternalIcon() {
  return (
    <svg {...base} width={13} height={13}>
      <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" />
    </svg>
  );
}

/** Key concept. */
export function LightbulbIcon() {
  return (
    <svg {...base} width={22} height={22}>
      <path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0012 3z" />
    </svg>
  );
}

/** Everyday campus context. */
export function SchoolIcon() {
  return (
    <svg {...base} width={22} height={22}>
      <path d="M3 10l9-5 9 5M5 10v9h14v-9M9 19v-5h6v5M12 5V3" />
    </svg>
  );
}

/** Small habit to start. */
export function SproutIcon() {
  return (
    <svg {...base} width={22} height={22}>
      <path d="M12 21v-9M12 12c0-4 3-6 7-6 0 4-3 6-7 6zM12 15c0-3-2-5-6-5 0 3 2 5 6 5zM8 21h8" />
    </svg>
  );
}

/** Reflection prompt. */
export function ReflectIcon() {
  return (
    <svg {...base} width={22} height={22}>
      <path d="M4 5h16a1 1 0 011 1v9a1 1 0 01-1 1h-7l-4 4v-4H4a1 1 0 01-1-1V6a1 1 0 011-1zM10.2 9.4a2 2 0 113 1.7c-.7.4-1.2.8-1.2 1.6M12 13.8v.1" />
    </svg>
  );
}

export function BookIcon({ read }: { readonly read: boolean }) {
  return (
    <svg {...base} strokeWidth={1.8} width={22} height={22}>
      <path
        d="M4 5.5C4 4.7 4.7 4 5.5 4H11v15H5.5A1.5 1.5 0 014 17.5v-12zM20 5.5c0-.8-.7-1.5-1.5-1.5H13v15h5.5a1.5 1.5 0 001.5-1.5v-12z"
        fill={read ? 'currentColor' : 'none'}
        fillOpacity={read ? 0.2 : 0}
      />
      {read ? <path d="M7.4 11.6l2 2 3.6-4" strokeWidth={2} /> : null}
    </svg>
  );
}
