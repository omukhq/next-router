'use client';

import type { Route } from 'next';
import NextLink from 'next/link';
import type { ComponentProps } from 'react';
import { type MoveHandlers, startMove } from './moves';

/** Next's `onNavigate` event: preventDefault stops the move. */
export type LinkNavigateEvent = { preventDefault: () => void };

export type LinkProps<T extends string> = Omit<
  ComponentProps<'a'>,
  'href' | 'onNavigate'
> &
  MoveHandlers & {
    /** A page of the app: Next's typed route (`typedRoutes: true`). */
    href: Route<T>;
    prefetch?: boolean | 'auto' | null;
    replace?: boolean;
    scroll?: boolean;
    onNavigate?: (event: LinkNavigateEvent) => void;
    transitionTypes?: string[];
  };

/**
 * Next's Link, which starts the progress bar. Next calls `onNavigate` only
 * for a move inside the app: not for a new tab, a click with a key held
 * down, or a click already stopped.
 *
 * `onRouteChangeStart`, `onRouteChangeComplete` and `onRouteChangeError` run
 * for this link's own move only, with the router events' arguments, just
 * after the router events' listeners.
 */
export function Link<T extends string>({
  href,
  onNavigate,
  onRouteChangeStart,
  onRouteChangeComplete,
  onRouteChangeError,
  ...props
}: LinkProps<T>) {
  return (
    <NextLink
      href={href}
      onNavigate={(event) => {
        let stopped = false;
        onNavigate?.({
          preventDefault() {
            stopped = true;
            event.preventDefault();
          },
        });
        if (stopped) return;
        // Next moves by itself: the move only waits for the page.
        void startMove(href, () => {}, {
          on: { onRouteChangeStart, onRouteChangeComplete, onRouteChangeError },
        });
      }}
      {...props}
    />
  );
}
