// The style guide's success check (MOT M6, CRD-07): a circle, then a tick, drawn once in 470ms. With reduced
// motion it shows already drawn. Decorative: the message next to it carries the words.
export function DrawnCheck({ size = 32 }: { size?: number }) {
  return (
    <svg className="check-draw shrink-0" viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false">
      <circle cx="32" cy="32" r="28" />
      <path d="M20 33l8 8 16-18" />
    </svg>
  );
}
