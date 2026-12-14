'use client';

import * as nav from 'next/navigation';
import { Fragment, useSyncExternalStore } from 'react';
import { browserMoves, progressBar } from './moves';
import { BAR_CLASS, BAR_CSS, STYLE_ID } from './style';

/** The Fragments that are on screen: more than one means two bars. */
const mounted = new Set<unknown>();

let commit: { path: string; ref: (instance: unknown) => () => void } | null =
  null;

/**
 * The ref of the Fragment for `path`: React calls it when it commits a page
 * with a new path, after the page's DOM is in place. The same function for
 * the same path, so React does not call it again on each draw.
 */
function commitRef(path: string) {
  if (commit?.path !== path) {
    commit = {
      path,
      ref(instance) {
        mounted.add(instance);
        if (mounted.size > 1 && process.env.NODE_ENV !== 'production') {
          console.warn(
            '@omuk/next-router: there is more than one <ProgressBar />. Keep one, first in <body> of the root layout.',
          );
        }
        browserMoves()?.committed(path);
        return () => {
          mounted.delete(instance);
        };
      },
    };
  }
  return commit.ref;
}

function noBar() {
  return null;
}

/**
 * The bar at the window's top while a page move runs, and the router's
 * watch on the page: when a new page is committed, and the visit count.
 * One only, first in <body> of the root layout, before the pages: React
 * draws in tree order, so it notes the new path before a page reads the
 * visit count (perVisit).
 */
export function ProgressBar({
  className,
  label = 'Loading',
}: {
  className?: string;
  /** Its name for a screen reader. */
  label?: string;
}) {
  const pathname = nav.usePathname();
  browserMoves()?.drawing(pathname);
  const value = useSyncExternalStore(
    progressBar.subscribe,
    progressBar.progress,
    noBar,
  );
  return (
    <>
      <style href={STYLE_ID} precedence="default">
        {BAR_CSS}
      </style>
      <Fragment key={pathname} ref={commitRef(pathname)} />
      {value !== null && (
        <progress
          data-slot="progress-bar"
          aria-label={label}
          className={className ? `${BAR_CLASS} ${className}` : BAR_CLASS}
          value={value}
          max={1}
          data-done={value === 1 || undefined}
        />
      )}
    </>
  );
}
