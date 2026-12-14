'use client';

import {
  Link,
  type MoveHandlers,
  type MoveResult,
  useRouter,
} from '@omuk/next-router';
import { useState } from 'react';

/** An alert for each event of one move: Link's props and push's options. */
const alertEachEvent: MoveHandlers = {
  onRouteChangeStart: (url) => alert(`routeChangeStart\n${url}`),
  onRouteChangeComplete: (url) => alert(`routeChangeComplete\n${url}`),
  onRouteChangeError: (error, url) =>
    alert(
      `routeChangeError (${error.timedOut ? 'timedout' : 'cancelled'})\n${url}`,
    ),
};

/** Buttons for each kind of move; each shows what its promise gave. */
export function Moves() {
  const router = useRouter();
  const [result, setResult] = useState('');

  async function show(label: string, move: Promise<MoveResult>) {
    setResult(`${label}: waiting`);
    const started = performance.now();
    const ended = await move;
    const ms = Math.round(performance.now() - started);
    const text = `${label}: ${ended} after ${ms} ms`;
    // Kept on window too: the page may be gone when the move ends.
    Object.assign(window, { lastResult: text });
    setResult(text);
  }

  return (
    <>
      <h1>Moves</h1>
      <p>
        Result: <output id="result">{result}</output>
      </p>
      <Link href="/lab/old" {...alertEachEvent}>
        Link to /lab/old with an alert for each event (it redirects to
        /lab/products)
      </Link>
      <button
        type="button"
        onClick={() => router.push('/lab/old', alertEachEvent)}
      >
        router.push /lab/old with an alert for each event
      </button>
      <button
        type="button"
        onClick={() => show('push /lab/slow', router.push('/lab/slow'))}
      >
        push /lab/slow
      </button>
      <button
        type="button"
        onClick={() =>
          show(
            'push /lab/bounce (back to /lab/moves)',
            router.push('/lab/bounce'),
          )
        }
      >
        push /lab/bounce (redirects back to this path)
      </button>
      <button
        type="button"
        onClick={() =>
          show('push /lab/old (to /lab/products)', router.push('/lab/old'))
        }
      >
        push /lab/old (redirects to /lab/products)
      </button>
      <button
        type="button"
        onClick={() =>
          show('push /lab/moves (current)', router.push('/lab/moves'))
        }
      >
        push /lab/moves (the current address)
      </button>
      <button
        type="button"
        onClick={() =>
          show(
            'push /lab/moves?tab=2 (search only)',
            router.push('/lab/moves?tab=2'),
          )
        }
      >
        push /lab/moves?tab=2 (search only)
      </button>
      <button
        type="button"
        onClick={() => {
          void show('first: push /lab/slow', router.push('/lab/slow'));
          setTimeout(() => void router.push('/lab'), 300);
        }}
      >
        push /lab/slow, then /lab after 300 ms (first is cancelled)
      </button>
      <button
        type="button"
        onClick={() =>
          show('push /lab/very-slow', router.push('/lab/very-slow'))
        }
      >
        push /lab/very-slow (17 s: timeout at 15 s)
      </button>
      <button
        type="button"
        onClick={() =>
          show(
            'replace /lab/slow + refresh',
            router.replace('/lab/slow', { refresh: true }),
          )
        }
      >
        replace /lab/slow with refresh
      </button>
      <button type="button" onClick={() => router.back('/lab')}>
        back, or /lab when this page came first
      </button>
    </>
  );
}
