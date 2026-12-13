'use client';

import { useState } from 'react';

/**
 * Copies `text`. "Copy" and "Copied" share one grid cell, so the button keeps
 * its width when the label changes.
 */
export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? 'Copied' : `Copy ${text}`}
    >
      <span data-hidden={copied ? '' : undefined}>Copy</span>
      <span data-hidden={copied ? undefined : ''}>Copied</span>
    </button>
  );
}
