// A page's loads, once for each visit.

import { browserMoves } from './moves';

/**
 * A page's loads: once for each visit to an address, however often the page
 * draws meanwhile. `use()` reads the promise; a new visit (another path, or
 * back to this one later) starts it again. Make it outside the component:
 *
 *   const visitLoad = perVisit<void>();
 *   use(visitLoad('orders', () => loadOrders()));
 *
 * On the server, each call starts its load: the server keeps nothing
 * between requests.
 */
export function perVisit<T>() {
  /** The loads of each visit still on screen or coming. */
  const byVisit = new Map<number, Map<string, Promise<T>>>();
  return function load(key: string, start: () => Promise<T>): Promise<T> {
    const moves = browserMoves();
    if (!moves) return start();
    // While a move is pending, React draws the shown page and the coming
    // one in turn: each keeps its loads, so neither starts again.
    for (const visit of byVisit.keys()) {
      if (!moves.isLive(visit)) byVisit.delete(visit);
    }
    const visit = moves.visit();
    const loads = byVisit.get(visit) ?? new Map<string, Promise<T>>();
    byVisit.set(visit, loads);
    const found = loads.get(key) ?? start();
    loads.set(key, found);
    return found;
  };
}
