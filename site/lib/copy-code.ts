// The code blocks' copy buttons. The server draws them (components/code.tsx,
// lib/docs.ts); one listener here copies the block before the button. Plain
// code with no effect: the site's nav starts it when its module loads.

/** A copy button's HTML: two labels in one grid cell, so its width stays. */
export const COPY_BUTTON =
  '<button type="button" class="copy" data-copy aria-label="Copy the code"><span>Copy</span><span>Copied</span></button>';

const SHOWN_MS = 2000;

async function copy(button: HTMLButtonElement) {
  const code = button.previousElementSibling?.textContent ?? '';
  await navigator.clipboard.writeText(code);
  button.dataset.copied = '';
  button.setAttribute('aria-label', 'Copied');
  setTimeout(() => {
    delete button.dataset.copied;
    button.setAttribute('aria-label', 'Copy the code');
  }, SHOWN_MS);
}

let listening = false;

/**
 * Starts the one listener, once. Call it from a client module's top level:
 * the repo's package.json says `sideEffects: false`, so a bare import of
 * this file would be dropped.
 */
export function listenForCopy() {
  if (listening || typeof document === 'undefined') return;
  listening = true;
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest('button[data-copy]');
    if (button instanceof HTMLButtonElement) void copy(button);
  });
}
