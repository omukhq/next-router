'use client';

import { useSyncExternalStore } from 'react';
import { readNone, readToasts, subscribe } from './router-log';

/** A toast for each router event, for 3 seconds. */
export function Toasts() {
  const toasts = useSyncExternalStore(subscribe, readToasts, readNone);
  return (
    <ol className="toasts" aria-live="polite" aria-label="Router events">
      {toasts.map((toast) => (
        <li key={toast.id} data-kind={toast.text.split(' ')[0]}>
          {toast.text}
        </li>
      ))}
    </ol>
  );
}
