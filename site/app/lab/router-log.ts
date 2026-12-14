// Every router event, from plain code with no component and no effect:
// `routerEvents` feeds a small store, and the components read it with
// useSyncExternalStore. The log keeps every event; a toast shows each one
// for 3 seconds.
import { type RouteChange, routerEvents } from '@omuk/next-router';

export type Entry = { id: number; text: string };

let log: Entry[] = [];
let toasts: Entry[] = [];
let nextId = 0;
const listeners = new Set<() => void>();
const started = typeof performance === 'undefined' ? 0 : performance.now();

function changed() {
  for (const listener of listeners) listener();
}

function where(url: string) {
  const parsed = new URL(url);
  return parsed.pathname + parsed.search;
}

function add(text: string) {
  nextId += 1;
  const at = ((performance.now() - started) / 1000).toFixed(2);
  const entry = { id: nextId, text };
  log = [...log, { id: nextId, text: `${at}s ${text}` }];
  toasts = [...toasts, entry];
  changed();
  setTimeout(() => {
    toasts = toasts.filter((toast) => toast !== entry);
    changed();
  }, 3000);
}

function move(name: string, url: string, { searchOnly }: RouteChange) {
  add(`${name} ${where(url)}${searchOnly ? ' (search only)' : ''}`);
}

if (typeof window !== 'undefined') {
  routerEvents.on('routeChangeStart', (url, change) =>
    move('routeChangeStart', url, change),
  );
  routerEvents.on('routeChangeComplete', (url, change) =>
    move('routeChangeComplete', url, change),
  );
  routerEvents.on('routeChangeError', (error, url) =>
    add(
      `routeChangeError ${where(url)} (${error.timedOut ? 'timedout' : 'cancelled'})`,
    ),
  );
}

const NONE: Entry[] = [];

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function readLog() {
  return log;
}

export function readToasts() {
  return toasts;
}

export function readNone() {
  return NONE;
}

export function clearLog() {
  log = [];
  changed();
}
