/**
 * Shared inline SVG symbol sprite rendered once in RootLayout.
 * Allows high-frequency icons (checkmarks, directional arrows) to render via
 * lightweight <use href="#..." /> references instead of repeating full SVG paths.
 */
export default function IconSprite() {
  return (
    <svg
      aria-hidden="true"
      className="sr-only"
      xmlns="http://www.w3.org/2000/svg"
    >
      <symbol id="i-check" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="10" />
        <path d="m16 9-5.5 5.5L8 12" />
      </symbol>
      <symbol id="i-arrow" viewBox="0 0 24 24">
        <path d="M5 12h14" />
        <path d="m12 5 7 7-7 7" />
      </symbol>
      <symbol id="i-move-r" viewBox="0 0 24 24">
        <path d="M18 8L22 12L18 16" />
        <path d="M2 12H22" />
      </symbol>
      <symbol id="i-move-d" viewBox="0 0 24 24">
        <path d="M8 18L12 22L16 18" />
        <path d="M12 2V22" />
      </symbol>
    </svg>
  );
}

