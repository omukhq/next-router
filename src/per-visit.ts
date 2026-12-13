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
  const loads = new Map<string, Promise<T>>();
  let loadsVisit = 0;
  return function load(key: string, start: () => Promise<T>): Promise<T> {
    const moves = browserMoves();
    if (!moves) return start();
    const visit = moves.visit();
    if (loadsVisit !== visit) {
      loads.clear();
      loadsVisit = visit;
    }
    const found = loads.get(key) ?? start();
    loads.set(key, found);
    return found;
  };
}
