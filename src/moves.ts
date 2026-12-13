// Page moves, outside React: when one starts, when it is complete, the
// progress bar, the router events, the visit count (perVisit) and whether
// this tab has moved since its first page (back).
//
// A move to a new path is complete when React commits the new page:
// <ProgressBar /> draws an empty Fragment, new for each path, whose ref
// calls `committed`. That works in every browser, after the page's DOM is
// in place. The Navigation API adds one case the Fragment cannot see: a
// redirect back to the same path (`/cart` → `/` → `/cart`), where Next writes
// the history but the path stays. It never calls `event.intercept()`, so
// Next keeps control of its moves.

import { type Bar, createBar } from './bar';
import {
  createEvents,
  type EventHub,
  RouteChangeError,
  type RouterEvents,
} from './events';

/** How a move ended. A move's promise never fails. */
export type MoveResult = 'complete' | 'cancelled' | 'timeout';

/** A move with no page after this ends with 'timeout'. */
export const MOVE_TIMEOUT_MS = 15_000;

/** A change to the search part: a value sets the key, null removes it. */
export type SearchUpdates = Record<string, string | number | boolean | null>;

/** The parts of the Navigation API that this file uses. */
type NavigationLike = EventTarget;
type NavigateEventLike = Event & {
  navigationType?: string;
  destination?: { url: string; sameDocument: boolean };
};

/** The parts of `window` that this file uses (a test gives its own). */
export type Host = {
  location: { href: string; pathname: string; search: string };
  addEventListener(type: 'popstate', listener: () => void): void;
  navigation?: NavigationLike;
};

type Pending = {
  url: string;
  resolve: (result: MoveResult) => void;
  timer: ReturnType<typeof setTimeout>;
  /** Back and Forward show no bar. */
  bar: boolean;
};

export type StartOptions = {
  /** Show the bar (false for Back and Forward). */
  bar?: boolean;
  /** A setParams move: keep its kept changes. */
  fromParams?: boolean;
};

export type Moves = ReturnType<typeof createMoves>;

export function createMoves(
  host: Host,
  events: EventHub,
  bar: Bar,
  timeoutMs = MOVE_TIMEOUT_MS,
) {
  const firstPath = host.location.pathname;
  let moved = false;
  /** The path the pages draw now, and a count that moves on with each new one. */
  let drawnPath = firstPath;
  let visit = 1;
  /** The path of the last page React committed. */
  let committedPath = firstPath;
  let pending: Pending | null = null;
  /** A search-only move whose history write is still to come. */
  let searchMove: string | null = null;
  /** A move timed out: its page, if it comes, completes with no start. */
  let late = false;
  /** setParams's changes that Next has not written yet, for this path. */
  let kept: { path: string; search: URLSearchParams } | null = null;

  function urlOf(href: string) {
    return new URL(href, host.location.href);
  }

  function settle(result: MoveResult) {
    const move = pending;
    if (!move) return;
    pending = null;
    clearTimeout(move.timer);
    if (move.bar) bar.finish();
    move.resolve(result);
    if (result === 'complete') {
      events.emit('routeChangeComplete', host.location.href, {
        searchOnly: false,
      });
    } else {
      events.emit(
        'routeChangeError',
        new RouteChangeError(result, move.url),
        move.url,
      );
    }
  }

  function wait(url: string, showBar: boolean): Promise<MoveResult> {
    return new Promise((resolve) => {
      pending = {
        url,
        resolve,
        bar: showBar,
        timer: setTimeout(() => {
          settle('timeout');
          late = true;
        }, timeoutMs),
      };
      if (showBar) bar.start();
    });
  }

  function emitSearchComplete(url: string) {
    if (host.navigation) searchMove = url;
    else events.emit('routeChangeComplete', url, { searchOnly: true });
  }

  /**
   * Starts a move to `href`; `run` asks Next for it. Done when the new page
   * is committed, or at once for a search-only move.
   */
  function start(
    href: string,
    run: () => void,
    options: StartOptions = {},
  ): Promise<MoveResult> {
    const url = urlOf(href).href;
    late = false;
    if (!options.fromParams) kept = null;
    // The current address: nothing to wait for.
    if (url === host.location.href) {
      run();
      return Promise.resolve('complete');
    }
    settle('cancelled');
    const searchOnly = urlOf(url).pathname === host.location.pathname;
    events.emit('routeChangeStart', url, { searchOnly });
    if (searchOnly) {
      emitSearchComplete(url);
      run();
      return Promise.resolve('complete');
    }
    const done = wait(url, options.bar ?? true);
    run();
    return done;
  }

  /** Called as the pages draw `pathname`, before the pages under it. */
  function drawing(pathname: string) {
    if (pathname !== firstPath) moved = true;
    if (pathname !== drawnPath) {
      drawnPath = pathname;
      visit += 1;
    }
  }

  /** Called when React commits a page with `pathname` (the Fragment's ref). */
  function committed(pathname: string) {
    if (pathname === committedPath) return;
    committedPath = pathname;
    kept = null;
    if (pending) {
      settle('complete');
    } else if (late) {
      late = false;
      events.emit('routeChangeComplete', host.location.href, {
        searchOnly: false,
      });
    } else {
      // A move that did not start here: Next's own router, a server action.
      const url = host.location.href;
      events.emit('routeChangeStart', url, { searchOnly: false });
      events.emit('routeChangeComplete', url, { searchOnly: false });
    }
  }

  /** The history changed (Navigation API, `currententrychange`). */
  function wrote() {
    const url = host.location.href;
    if (kept && kept.search.toString() === host.location.search.slice(1)) {
      kept = null;
    }
    // After the commit: a new path's Fragment completes its move first.
    queueMicrotask(() => {
      if (searchMove === url) {
        searchMove = null;
        events.emit('routeChangeComplete', url, { searchOnly: true });
      } else if (pending && host.location.pathname === committedPath) {
        // The path stayed: a redirect back to the same path.
        settle('complete');
      }
    });
  }

  /** Back or Forward to `href`, inside this page (no full load). */
  function traversing(href: string) {
    const url = urlOf(href).href;
    late = false;
    kept = null;
    settle('cancelled');
    const searchOnly = urlOf(url).pathname === committedPath;
    events.emit('routeChangeStart', url, { searchOnly });
    if (searchOnly) {
      events.emit('routeChangeComplete', url, { searchOnly: true });
    } else {
      void wait(url, false);
    }
  }

  /**
   * The address for a setParams change, built on the changes Next has not
   * written yet. Null while a move to another path is pending: the page is
   * leaving, and a new move would cancel it.
   */
  function searchWith(updates: SearchUpdates): string | null {
    if (pending) return null;
    const path = host.location.pathname;
    const base =
      kept?.path === path
        ? kept.search
        : new URLSearchParams(host.location.search);
    const search = new URLSearchParams(base);
    for (const [key, value] of Object.entries(updates)) {
      if (value === null) search.delete(key);
      else search.set(key, String(value));
    }
    kept = { path, search };
    const query = search.toString();
    return query ? `${path}?${query}` : path;
  }

  return {
    start,
    drawing,
    committed,
    wrote,
    traversing,
    searchWith,
    hasMoved() {
      return moved;
    },
    visit() {
      return visit;
    },
  };
}

/** Listens to the browser: Back and Forward, and the history writes. */
export function listen(host: Host, moves: Moves) {
  const navigation = host.navigation;
  if (navigation) {
    navigation.addEventListener('navigate', (event: NavigateEventLike) => {
      const destination = event.destination;
      if (event.navigationType !== 'traverse' || !destination?.sameDocument) {
        return;
      }
      moves.traversing(destination.url);
    });
    navigation.addEventListener('currententrychange', () => moves.wrote());
  } else {
    host.addEventListener('popstate', () =>
      moves.traversing(host.location.href),
    );
  }
}

/** The events that `useRouter().events` gives. */
const eventHub = createEvents();
/** The same object, without `emit`: only the package sends events. */
export const routerEvents: RouterEvents = eventHub;
/** The bar that <ProgressBar /> draws. */
export const progressBar = createBar();

let shared: Moves | null = null;

/** This tab's moves; null on the server, which has no moves. */
export function browserMoves(): Moves | null {
  if (typeof window === 'undefined') return null;
  if (!shared) {
    const host: Host = window;
    shared = createMoves(host, eventHub, progressBar);
    listen(host, shared);
  }
  return shared;
}

/** Starts a move in this tab; on the server, it only runs `run`. */
export function startMove(
  href: string,
  run: () => void,
  options?: StartOptions,
): Promise<MoveResult> {
  const moves = browserMoves();
  if (!moves) {
    run();
    return Promise.resolve('complete');
  }
  return moves.start(href, run, options);
}
