'use client';

import {
  Link,
  type MoveHandlers,
  type MoveResult,
  useRouter,
} from 'omuk-next-router';
import { useState } from 'react';

/** An alert for each event of one move: Link's props and push's options. */
const alertEachEvent: MoveHandlers = {
  onRouteChangeStart: (url) => alert(`routeChangeStart\n${url}`),
  onRouteChangeComplete: (url) => alert(`routeChangeComplete\n${url}`),
  onRouteChangeError: (error, url) =>
    alert(
      `routeChangeError (${error.timeout ? 'timeout' : 'cancelled'})\n${url}`,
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
      <Link href="/old" {...alertEachEvent}>
        Link to /old with an alert for each event (it redirects to /products)
      </Link>
      <button type="button" onClick={() => router.push('/old', alertEachEvent)}>
        router.push /old with an alert for each event
      </button>
      <button
        type="button"
        onClick={() => show('push /slow', router.push('/slow'))}
      >
        push /slow
      </button>
      <button
        type="button"
        onClick={() =>
          show('push /bounce (back to /moves)', router.push('/bounce'))
        }
      >
        push /bounce (redirects back to this path)
      </button>
      <button
        type="button"
        onClick={() => show('push /old (to /products)', router.push('/old'))}
      >
        push /old (redirects to /products)
      </button>
      <button
        type="button"
        onClick={() => show('push /moves (current)', router.push('/moves'))}
      >
        push /moves (the current address)
      </button>
      <button
        type="button"
        onClick={() =>
          show('push /moves?tab=2 (search only)', router.push('/moves?tab=2'))
        }
      >
        push /moves?tab=2 (search only)
      </button>
      <button
        type="button"
        onClick={() => {
          void show('first: push /slow', router.push('/slow'));
          setTimeout(() => void router.push('/'), 300);
        }}
      >
        push /slow, then / after 300 ms (first is cancelled)
      </button>
      <button
        type="button"
        onClick={() => show('push /very-slow', router.push('/very-slow'))}
      >
        push /very-slow (17 s: timeout at 15 s)
      </button>
      <button
        type="button"
        onClick={() =>
          show(
            'replace /slow + refresh',
            router.replace('/slow', { refresh: true }),
          )
        }
      >
        replace /slow with refresh
      </button>
      <button type="button" onClick={() => router.back('/')}>
        back, or / when this page came first
      </button>
      <button
        type="button"
        onClick={() => {
          router.events.on(
            'routeChangeComplete',
            () => setResult('once: complete fired'),
            {
              once: true,
            },
          );
          void router.push('/slow');
        }}
      >
        once listener, then push /slow
      </button>
    </>
  );
}
