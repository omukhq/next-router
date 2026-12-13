// The progress bar's value, outside React. It shows how far a page move is,
// as a guess, as nextjs-toploader does: it starts at a tenth and creeps
// toward nine tenths, slower as it goes. When the move ends, it fills, stays
// a moment and fades. A move that ends before the bar shows (it fades in
// after 150 ms, style.ts) skips the fill, so a fast move shows nothing.

/** The bar fades in after this (style.ts). */
export const SHOWS_AFTER_MS = 150;
/** How often the bar creeps on. */
const CREEP_MS = 200;
/** How long the full bar stays, then fades (style.ts). */
const FADE_MS = 400;
const START = 0.1;
const CEILING = 0.9;
/** The part of the way left to the ceiling that each creep takes. */
const CREEP_STEP = 0.08;

export type Bar = {
  start(): void;
  finish(): void;
  /** How far the bar is (1: full, fading), or null when there is none. */
  progress(): number | null;
  subscribe(listener: () => void): () => void;
};

export function createBar(): Bar {
  const listeners = new Set<() => void>();
  let value: number | null = null;
  let startedAt = 0;
  let creep: ReturnType<typeof setInterval> | undefined;
  let fade: ReturnType<typeof setTimeout> | undefined;

  function emit() {
    for (const listener of listeners) listener();
  }

  function start() {
    clearTimeout(fade);
    clearInterval(creep);
    startedAt = Date.now();
    value = START;
    creep = setInterval(() => {
      const now = value ?? START;
      value = now + (CEILING - now) * CREEP_STEP;
      emit();
    }, CREEP_MS);
    emit();
  }

  function finish() {
    clearInterval(creep);
    if (value === null) return;
    if (Date.now() - startedAt < SHOWS_AFTER_MS) {
      value = null;
      emit();
      return;
    }
    value = 1;
    emit();
    fade = setTimeout(() => {
      value = null;
      emit();
    }, FADE_MS);
  }

  return {
    start,
    finish,
    progress() {
      return value;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
