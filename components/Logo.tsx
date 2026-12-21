// Same artwork as app/icon.svg, the browser tab icon, so the logo matches everywhere.
export function Logo() {
  return (
    <span className="logo" aria-hidden="true">
      <svg viewBox="0 0 32 32">
        <rect width="32" height="32" rx="8" className="logo-bg" />
        <path d="M9 16.5l4.5 4.5L23 11.5" className="logo-tick" />
      </svg>
    </span>
  );
}
