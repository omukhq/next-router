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
  type RouterEventHandler,
  type RouterEvents,
} from './events';

/** How a move ended. A move's promise never fails. */
export type MoveResult = 'completed' | 'cancelled' | 'timedout';

/** A move with no page after this ends with 'timedout'. */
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
  /** Its page is committed: it completes unless Next moves on (see land). */
  landed: boolean;
  /** This move's own handlers (Link's event props). */
  on?: MoveHandlers;
};

/** One move's own event handlers: Link's `onRouteChange…` props. */
export type MoveHandlers = {
  onRouteChangeStart?: RouterEventHandler<'routeChangeStart'>;
  onRouteChangeComplete?: RouterEventHandler<'routeChangeComplete'>;
  onRouteChangeError?: RouterEventHandler<'routeChangeError'>;
};

/** Runs a move's own handler after the router events' listeners. */
function later(run: (() => void) | undefined) {
  if (run) queueMicrotask(run);
}

/**
 * Runs `run` after the work React has queued now: the effects of the
 * commit that is running. React's scheduler queues its work as
 * MessageChannel messages, and a commit's effects can come one message
 * after the commit. Two messages of our own come after both.
 */
function afterReactWork(run: () => void) {
  if (typeof MessageChannel === 'undefined') {
    setTimeout(run, 0);
    return;
  }
  const channel = new MessageChannel();
  let hops = 0;
  channel.port1.onmessage = () => {
    hops += 1;
    if (hops < 2) {
      channel.port2.postMessage(null);
      return;
    }
    channel.port1.close();
    run();
  };
  channel.port2.postMessage(null);
}

export type StartOptions = {
  /** Show the bar (false for Back and Forward). */
  bar?: boolean;
  /** A setParams move: keep its kept changes. */
  fromParams?: boolean;
  /** This move's own handlers (Link's event props). */
  on?: MoveHandlers;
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
  /**
   * Visits: a number for each arrival at a path. While a move is pending,
   * React draws both pages (the shown one on an urgent update, the coming one
   * in the move's transition), so each of the two keeps its own number.
   */
  let visits = 1;
  /** The visit of the page the pages draw now. */
  let visit = 1;
  /** The path of the last page React committed, and its visit. */
  let committedPath = firstPath;
  let committedVisit = 1;
  /** The path React draws for a move that has not committed, and its visit. */
  let comingPath: string | null = null;
  let comingVisit = 0;
  let pending: Pending | null = null;
  /** A search-only move whose history write is still to come. */
  let searchMove: { url: string; on?: MoveHandlers } | null = null;
  /** A move timed out: its page, if it comes, completes with no start. */
  let late = false;
  /** setParams's changes that Next has not written yet, for this path. */
  let kept: { path: string; search: URLSearchParams } | null = null;
  /** The address of the last move the package asked Next for. */
  let askedFor: string | null = null;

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
    if (result === 'completed') {
      const url = host.location.href;
      const change = { searchOnly: false };
      events.emit('routeChangeComplete', url, change);
      const handler = move.on?.onRouteChangeComplete;
      later(handler && (() => handler(url, change)));
    } else {
      const error = new RouteChangeError(result, move.url);
      events.emit('routeChangeError', error, move.url);
      const handler = move.on?.onRouteChangeError;
      later(handler && (() => handler(error, move.url)));
    }
  }

  /**
   * The move's page is committed: it completes after React's work for the
   * commit, not at once. A page that calls `redirect()` after it starts to
   * stream commits its own address first, and Next's redirect boundary
   * then starts the move to the target from an effect. That move
   * (`redirected`) keeps this one pending, so the move completes on the
   * real page.
   */
  function land() {
    const move = pending;
    if (!move || move.landed) return;
    move.landed = true;
    afterReactWork(() => {
      if (pending === move && move.landed) settle('completed');
    });
  }

  /** Next started a move of its own after the page landed: a redirect. */
  function redirected() {
    if (pending?.landed) pending.landed = false;
  }

  /**
   * Next started a move (`onRouterTransitionStart`, from the app's
   * instrumentation). Ours: nothing to do. After a landed page: a redirect.
   * Else a move that Next started without the package (its own Link or
   * router, a server action): it gets the bar and the events too.
   */
  function transitionStarted(href: string, type: string) {
    if (type === 'traverse') return;
    const url = urlOf(href).href;
    // Next's report of the move the package just asked for (a search-only
    // move has no pending move to compare with).
    if (url === askedFor) {
      askedFor = null;
      return;
    }
    if (pending && !pending.landed && pending.url === url) return;
    if (pending?.landed) {
      redirected();
      return;
    }
    void start(url, () => {});
  }

  /** How a move that a new one replaces ends: its page may already be in. */
  function replaced() {
    settle(pending?.landed ? 'completed' : 'cancelled');
  }

  function wait(
    url: string,
    showBar: boolean,
    on?: MoveHandlers,
  ): Promise<MoveResult> {
    return new Promise((resolve) => {
      pending = {
        url,
        resolve,
        bar: showBar,
        landed: false,
        on,
        timer: setTimeout(() => {
          settle('timedout');
          late = true;
        }, timeoutMs),
      };
      if (showBar) bar.start();
    });
  }

  function emitSearchComplete(url: string, on?: MoveHandlers) {
    if (host.navigation) {
      searchMove = { url, on };
      return;
    }
    const change = { searchOnly: true };
    events.emit('routeChangeComplete', url, change);
    const handler = on?.onRouteChangeComplete;
    later(handler && (() => handler(url, change)));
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
    askedFor = url;
    if (!options.fromParams) kept = null;
    // The current address: nothing to wait for. A pending move ends here:
    // Next drops it for this one.
    if (url === host.location.href) {
      replaced();
      run();
      return Promise.resolve('completed');
    }
    replaced();
    const change = {
      searchOnly: urlOf(url).pathname === host.location.pathname,
    };
    events.emit('routeChangeStart', url, change);
    const onStart = options.on?.onRouteChangeStart;
    later(onStart && (() => onStart(url, change)));
    if (change.searchOnly) {
      emitSearchComplete(url, options.on);
      run();
      return Promise.resolve('completed');
    }
    const done = wait(url, options.bar ?? true, options.on);
    run();
    return done;
  }

  /** Called as the pages draw `pathname`, before the pages under it. */
  function drawing(pathname: string) {
    if (pathname !== firstPath) moved = true;
    if (pathname === committedPath) {
      visit = committedVisit;
    } else if (pathname === comingPath) {
      visit = comingVisit;
    } else {
      visits += 1;
      comingPath = pathname;
      comingVisit = visits;
      visit = comingVisit;
    }
  }

  /** Called when React commits a page with `pathname` (the Fragment's ref). */
  function committed(pathname: string) {
    if (pathname === committedPath) return;
    committedPath = pathname;
    if (pathname === comingPath) {
      committedVisit = comingVisit;
    } else {
      visits += 1;
      committedVisit = visits;
    }
    comingPath = null;
    visit = committedVisit;
    kept = null;
    if (pending) {
      land();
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
      if (searchMove?.url === url) {
        const handler = searchMove.on?.onRouteChangeComplete;
        searchMove = null;
        const change = { searchOnly: true };
        events.emit('routeChangeComplete', url, change);
        later(handler && (() => handler(url, change)));
      } else if (pending && host.location.pathname === committedPath) {
        // The path stayed: a redirect back to the same path.
        land();
      }
    });
  }

  /** Back or Forward to `href`, inside this page (no full load). */
  function traversing(href: string) {
    const url = urlOf(href).href;
    late = false;
    kept = null;
    replaced();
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
    redirected,
    transitionStarted,
    searchWith,
    hasMoved() {
      return moved;
    },
    /** Whether a visit's page is on screen or still coming. */
    isLive(visitNumber: number) {
      return (
        visitNumber === committedVisit ||
        (comingPath !== null && visitNumber === comingVisit)
      );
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
      if (!destination?.sameDocument) return;
      if (event.navigationType === 'traverse')
        moves.traversing(destination.url);
      else moves.redirected();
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
    return Promise.resolve('completed');
  }
  return moves.start(href, run, options);
}
