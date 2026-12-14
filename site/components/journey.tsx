'use client';

import {
  Link,
  type MoveResult,
  usePathname,
  useRouter,
} from '@omuk/next-router';
import { type ReactNode, useState, useSyncExternalStore } from 'react';
import { STATIONS } from './stations';
import { readIdle, readTrip, subscribe } from './trip-store';

type Shown = MoveResult | 'waiting' | null;
type Href = (typeof STATIONS)[number]['href'];

/**
 * The home page's first panel: the same pages by `<Link>` and by
 * `router.push`, one bar and one events log for both. The opened page shows
 * under the panel.
 */
export function Journey({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const trip = useSyncExternalStore(subscribe, readTrip, readIdle);
  const [pushed, setPushed] = useState<Shown>(null);

  async function push(href: Href) {
    setPushed('waiting');
    setPushed(await router.push(href, { scroll: false }));
  }

  return (
    <section className="journey" aria-labelledby="journey-title">
      <h2 id="journey-title">Try it</h2>
      <p>
        Open a page with a link or with <code>router.push</code>: the same bar
        at the window's top, the same events. Press another before the page
        comes, and the first move is cancelled.
      </p>
      <section className="ways" aria-labelledby="by-link">
        <h3 id="by-link">
          With <code>&lt;Link&gt;</code>
        </h3>
        <ul>
          {STATIONS.map((station) => (
            <li key={station.href}>
              <Link
                href={station.href}
                scroll={false}
                aria-current={pathname === station.href ? 'page' : undefined}
              >
                {station.name}
              </Link>
              <small>{station.note}</small>
            </li>
          ))}
        </ul>
      </section>
      <section className="ways" aria-labelledby="by-router">
        <h3 id="by-router">
          With <code>useRouter()</code>
        </h3>
        <ul>
          {STATIONS.map((station) => (
            <li key={station.href}>
              <button type="button" onClick={() => push(station.href)}>
                push('{station.href}')
              </button>
              <small>{station.note}</small>
            </li>
          ))}
        </ul>
        <p className="result">
          The last push gave:{' '}
          <output className="chip" data-result={pushed ?? undefined}>
            {pushed === null
              ? 'nothing yet'
              : pushed === 'waiting'
                ? 'waiting…'
                : `'${pushed}'`}
          </output>
        </p>
      </section>
      <section className="log" aria-labelledby="log-title">
        <h3 id="log-title">Router events</h3>
        <ol aria-live="polite">
          {trip.log.length === 0 ? (
            <li className="empty">The events of each move show here.</li>
          ) : (
            trip.log.map((entry) => (
              <li key={entry.id} data-kind={entry.kind}>
                <time>{entry.at}</time>
                <span>
                  <strong>{entry.kind}</strong> {entry.text}
                </span>
              </li>
            ))
          )}
        </ol>
      </section>
      {children}
    </section>
  );
}
