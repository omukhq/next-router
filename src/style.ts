// The progress bar's look: the package's one style file. <ProgressBar />
// puts it in the page once (React hoists and dedupes a <style> with an
// `href`), so an app needs no CSS import and no Tailwind.
//
// A thin bar across the window's top, as nextjs-toploader draws it. Its
// value creeps on, then fills; the value slides to each step in 200 ms, and
// the full bar stays 200 ms, then fades in 200 ms. It fades in after 150 ms
// (bar.ts, SHOWS_AFTER_MS), so a fast move shows nothing. Fixed, so it moves
// nothing. Reduced motion: the value jumps.
//
// An app sets the colour and the height with two custom properties; the
// colour falls back to Omuk UI's accent, then to the text colour.

export const STYLE_ID = 'omuk-next-router';

export const BAR_CLASS = 'omuk-progress-bar';

export const BAR_CSS = `
@keyframes omuk-progress-bar-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes omuk-progress-bar-out { from { opacity: 1; } to { opacity: 0; } }
.${BAR_CLASS} {
  --bar-color: var(--omuk-progress-bar-color, var(--color-accent, currentColor));
  position: fixed;
  inset-inline: 0;
  top: 0;
  z-index: 100;
  display: block;
  width: 100%;
  height: var(--omuk-progress-bar-height, 2px);
  appearance: none;
  border: 0;
  pointer-events: none;
  background: transparent;
  color: var(--bar-color);
  animation: omuk-progress-bar-in 150ms 150ms ease-out both;
}
.${BAR_CLASS}[data-done] {
  animation: omuk-progress-bar-out 200ms 200ms linear both;
}
.${BAR_CLASS}::-webkit-progress-bar {
  background: transparent;
}
.${BAR_CLASS}::-webkit-progress-value {
  background-color: var(--bar-color);
  transition: inline-size 200ms ease;
}
.${BAR_CLASS}::-moz-progress-bar {
  background-color: var(--bar-color);
  transition: inline-size 200ms ease;
}
@media (prefers-reduced-motion: reduce) {
  .${BAR_CLASS}::-webkit-progress-value { transition: none; }
  .${BAR_CLASS}::-moz-progress-bar { transition: none; }
}
`;
