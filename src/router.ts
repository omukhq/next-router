// The router that useRouter() gives: Next's router, whose moves start the
// progress bar and tell when the new page is committed.

import type { Route } from 'next';
import type { useRouter as useNextRouter } from 'next/navigation';
import type { RouterEvents } from './events';
import {
  browserMoves,
  type MoveHandlers,
  type MoveResult,
  routerEvents,
  type SearchUpdates,
  startMove,
} from './moves';

type NextRouter = ReturnType<typeof useNextRouter>;

/** `onRouteChange…` run for this move only, as Link's props do. */
export type MoveOptions = MoveHandlers & {
  /** false: keep the scroll place (Next's `scroll`). */
  scroll?: boolean;
  /** Ask the server for the pages' data again first (a new session, say). */
  refresh?: boolean;
};

export type SetParamsOptions = {
  /** Add a history entry (Back returns to the old params). Default: replace. */
  push?: boolean;
};

export interface Router {
  /** Opens `href`. Done when the new page is committed; never fails. */
  push<T extends string>(
    href: Route<T>,
    options?: MoveOptions,
  ): Promise<MoveResult>;
  /** As push, in place of this page in the history. */
  replace<T extends string>(
    href: Route<T>,
    options?: MoveOptions,
  ): Promise<MoveResult>;
  /** Back to the page before, or to `fallback` when this page came first. */
  back<T extends string>(fallback: Route<T>): void;
  refresh(): void;
  prefetch<T extends string>(href: Route<T>): void;
  /**
   * Changes the search part: a value sets the key, null removes it. Calls in
   * a row add up. It does not scroll. 'cancelled' while a move to another
   * page is pending (the page is leaving).
   */
  setParams(
    updates: SearchUpdates,
    options?: SetParamsOptions,
  ): Promise<MoveResult>;
  events: RouterEvents;
}

/**
 * An address built at run time (setParams) as Next's typed route. The one
 * cast: the address is this page's own path with a new search part, which
 * the route types cannot know.
 */
function asRoute(href: string): Route {
  return href as Route;
}

export function createRouter(next: NextRouter): Router {
  function move<T extends string>(
    href: Route<T>,
    kind: 'push' | 'replace',
    options: MoveOptions = {},
  ) {
    const { onRouteChangeStart, onRouteChangeComplete, onRouteChangeError } =
      options;
    return startMove(
      href,
      () => {
        if (options.refresh) next.refresh();
        const nextOptions = { scroll: options.scroll };
        if (kind === 'push') next.push(href, nextOptions);
        else next.replace(href, nextOptions);
      },
      {
        on: { onRouteChangeStart, onRouteChangeComplete, onRouteChangeError },
      },
    );
  }

  return {
    push(href, options) {
      return move(href, 'push', options);
    },
    replace(href, options) {
      return move(href, 'replace', options);
    },
    back(fallback) {
      if (browserMoves()?.hasMoved()) next.back();
      else void move(fallback, 'push');
    },
    refresh() {
      next.refresh();
    },
    prefetch(href) {
      next.prefetch(href);
    },
    setParams(updates, options = {}) {
      const moves = browserMoves();
      const href = moves?.searchWith(updates);
      if (!moves || href == null) return Promise.resolve('cancelled');
      const route = asRoute(href);
      return moves.start(
        route,
        () => {
          if (options.push) next.push(route, { scroll: false });
          else next.replace(route, { scroll: false });
        },
        { fromParams: true },
      );
    },
    events: routerEvents,
  };
}
