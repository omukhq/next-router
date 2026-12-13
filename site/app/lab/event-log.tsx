'use client';

import { useSyncExternalStore } from 'react';
import { analytics } from './analytics';
import { clearLog, readLog, readNone, subscribe } from './router-log';

/** Every router event, newest last (the store in router-log.ts). */
export function EventLog() {
  const lines = useSyncExternalStore(subscribe, readLog, readNone);
  return (
    <aside aria-label="Router events">
      <p>
        analytics.pages:{' '}
        <output id="analytics">{analytics.pages.join(' ')}</output>{' '}
        <button type="button" onClick={clearLog}>
          Clear
        </button>
      </p>
      <ol id="events">
        {lines.map((line) => (
          <li key={line.id}>{line.text}</li>
        ))}
      </ol>
    </aside>
  );
}
