// The router events log on the home page: plain code with no component and
// no effect. Components read it with useSyncExternalStore.
import { type RouteChange, routerEvents } from '@omuk/next-router';

export type EventKind =
  | 'routeChangeStart'
  | 'routeChangeComplete'
  | 'routeChangeError';

export type LogEntry = {
  id: number;
  kind: EventKind;
  /** Seconds since the first start of these moves. */
  at: string;
  text: string;
};

export type Trip = { log: LogEntry[] };

const KEEP = 6;
const IDLE: Trip = { log: [] };

let trip = IDLE;
let nextId = 0;
/** When the first of the pending moves started; null with none pending. */
let firstStart: number | null = null;
const listeners = new Set<() => void>();

function where(url: string) {
  const parsed = new URL(url);
  return parsed.pathname + parsed.search;
}

function add(kind: EventKind, text: string) {
  nextId += 1;
  const since = performance.now() - (firstStart ?? performance.now());
  const at = `${(since / 1000).toFixed(2)}s`;
  trip = { log: [...trip.log, { id: nextId, kind, at, text }].slice(-KEEP) };
  for (const listener of listeners) listener();
}

function label(url: string, { searchOnly }: RouteChange) {
  return searchOnly ? `${where(url)} (search only)` : where(url);
}

if (typeof window !== 'undefined') {
  routerEvents.on('routeChangeStart', (url, change) => {
    firstStart ??= performance.now();
    add('routeChangeStart', label(url, change));
  });
  routerEvents.on('routeChangeComplete', (url, change) => {
    add('routeChangeComplete', label(url, change));
    firstStart = null;
  });
  routerEvents.on('routeChangeError', (error, url) => {
    const reason = error.timedOut ? 'timedout' : 'cancelled';
    add('routeChangeError', `${where(url)} (${reason})`);
    // Cancelled: the next move has already started, so keep counting.
    if (error.timedOut) firstStart = null;
  });
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function readTrip() {
  return trip;
}

export function readIdle() {
  return IDLE;
}
