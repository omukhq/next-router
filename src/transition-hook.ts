// Next's own report of each move it starts (`onRouterTransitionStart`, from
// the app's client instrumentation). With it, the package also sees:
//
// - a page that calls `redirect()` after it starts to stream: Next commits
//   that page's address, then starts the move to the target. The move then
//   completes on the target, not on the address in between.
// - a move that Next starts without the package: its own `Link` or
//   `useRouter`, a server action's redirect. It gets the bar and the events.
//
// Add it in next.config.ts:
//
//   instrumentationClientInject: ['@omuk/next-router/instrumentation']
//
// or re-export it from the app's instrumentation-client.ts:
//
//   export { onRouterTransitionStart } from '@omuk/next-router/instrumentation';

import { browserMoves } from './moves';

export function onRouterTransitionStart(
  url: string,
  navigationType: 'push' | 'replace' | 'traverse',
) {
  browserMoves()?.transitionStarted(url, navigationType);
}
