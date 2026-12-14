'use client';

import { type MoveResult, useRouter } from '@omuk/next-router';
import { useState } from 'react';

type Shown = MoveResult | 'waiting' | null;

/** Three pushes, each with the result its promise gave. */
export function PushDemo() {
  const router = useRouter();
  const [shown, setShown] = useState<Shown>(null);

  async function show(move: Promise<MoveResult>) {
    setShown('waiting');
    setShown(await move);
  }

  /** The first move is slow and never to the current page: it redirects. */
  function pushTwice() {
    void show(router.push('/old-address', { scroll: false }));
    setTimeout(() => void router.push('/checkout', { scroll: false }), 300);
  }

  return (
    <section className="try" aria-label="Try push">
      <menu>
        <li>
          <button
            type="button"
            onClick={() => show(router.push('/checkout', { scroll: false }))}
          >
            push('/checkout')
          </button>
        </li>
        <li>
          <button type="button" onClick={pushTwice}>
            push('/old-address'), then another
          </button>
        </li>
        <li>
          <button
            type="button"
            onClick={() => show(router.push('/lost', { scroll: false }))}
          >
            push a page that takes 17 s
          </button>
        </li>
      </menu>
      <p>
        The promise gave:{' '}
        <output className="chip" data-result={shown ?? undefined}>
          {shown === null
            ? 'press a button'
            : shown === 'waiting'
              ? 'waiting…'
              : `'${shown}'`}
        </output>
      </p>
    </section>
  );
}
