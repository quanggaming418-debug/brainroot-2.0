/** Thin, rounded "opens / goes to" arrow used on cards and external links (decorative; the text carries the meaning). */
export function ArrowUpRightIcon({ size = 16 }: { readonly size?: number }) {
  return (
    <svg
      className="gc-icon-arrow"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M7 17 17 7" />
      <path d="M8.5 7H17v8.5" />
    </svg>
  );
}
