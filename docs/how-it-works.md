# How it works

## When a move is complete

A move is complete when React commits the new page's first frame. Two signals tell it:

| Signal | Used for | Works in |
|---|---|---|
| An empty `Fragment` in `<ProgressBar />`, keyed by the path. React calls its ref when it commits a page with a new path, after the page's DOM is in place. | Every move to a new path, Back and Forward too | Every browser |
| The Navigation API's `currententrychange` event | A redirect back to the same path (on `/cart`, a link to `/` that the server sends back to `/cart`): Next writes the history, but the path stays, so no new Fragment comes | Browsers with the Navigation API |

- Next writes the history in an insertion effect, during the same commit. The Fragment's ref runs later in that
  commit. The move does not complete at the ref: it completes after React's work for that commit (two
  `MessageChannel` messages later, the way React's scheduler queues its work), with no effect of its own.
- Why it waits: a page that calls `redirect()` after it starts to stream commits its own address first. Next's
  redirect boundary then starts the move to the target from an effect. Next reports that move to
  `onRouterTransitionStart` (`@omuk/next-router/instrumentation`), which keeps the first move pending, so it completes
  on the target page with one start and one complete. Without the hook, the redirect counts as two moves.
- The same hook sees moves that Next starts without the package (its own `Link` or router, a server action's
  redirect): they get the bar and the events too.
- The package never calls `event.intercept()`: Next keeps control of its own moves.
- A move that changes only the search part has no new page to wait for: it gives `'completed'` at once. With the
  Navigation API, its `routeChangeComplete` fires at its history write; without it, at the call.
- Back and Forward start on the Navigation API's `navigate` event (`popstate` without it), and complete by the
  Fragment's ref.

## The visit count

`<ProgressBar />` draws before the pages. As it draws a new path, the visit count goes up by one, so a page under it
sees the new count in the same draw. `perVisit` clears its loads when the count changes.

The first path and visit 1 are set on first use, from the address, so a page that draws before the bar (for example,
inside a `<Suspense>` boundary that resolves first) still sees visit 1.

## `back(fallback)`

The package keeps its own flag: "this tab showed another path since its first page". `navigation.canGoBack` is not
enough: it is also true when the page before is outside the app or the sign-in page.

## The search params

`setParams` keeps the changes that Next has not written yet, for the current path. It drops them at their own
history write, at a move to another path, and at Back or Forward, so a page's params never go to the next page.

## Limits

| Limit | Why |
|---|---|
| A page with a `loading.tsx` completes on its skeleton. | That is the first frame React commits. |
| A draw that React throws away can still count a visit, so `perVisit` loads again with no real visit. | The count moves during the draw, before the commit. |
| Next can draw the next page before the move ("instant navigations"). A page drawn early reads the old visit count. | The bar sees the path only when React draws it. |
| Without the Navigation API, a redirect back to the same path ends by the 15 s timeout. | No other signal sees that history write. |
| The package follows Next's commit timing. | The `next` peer range is pinned (`>=16.5 <17`). Test the moves again before a Next upgrade. |
