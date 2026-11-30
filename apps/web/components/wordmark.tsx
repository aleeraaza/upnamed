/** Upnamed logo: a dark tile with three answer lines, and the lowercase wordmark. */
export function Wordmark({ inverted = false }: { inverted?: boolean }) {
  const tile = inverted ? "var(--color-marker)" : "var(--color-ink)";
  const lines = inverted ? "var(--color-ink)" : "var(--color-marker)";
  return (
    <span className="inline-flex items-center gap-2.5 font-display text-2xl font-extrabold tracking-tight">
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
        <rect x="1" y="1" width="24" height="24" rx="6" fill={tile} />
        <path d="M7 9h12M7 13h8M7 17h5" stroke={lines} strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      upnamed
    </span>
  );
}
