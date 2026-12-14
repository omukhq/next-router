'use client';

import { perVisit, usePathname } from '@omuk/next-router';
import { use, useState } from 'react';

const visitLoad = perVisit<string>();
let loads = 0;

/** A pretend load of 300 ms, counted. */
function loadStation(pathname: string) {
  loads += 1;
  const count = loads;
  return new Promise<string>((resolve) =>
    setTimeout(() => resolve(`load ${count}, for ${pathname}`), 300),
  );
}

/** perVisit: a load for each visit, none for a draw. */
export function VisitDemo() {
  const pathname = usePathname();
  const data = use(visitLoad('station', () => loadStation(pathname)));
  const [draws, setDraws] = useState(1);
  return (
    <section className="try" aria-label="Try perVisit">
      <menu>
        <li>
          <button type="button" onClick={() => setDraws((n) => n + 1)}>
            Draw again
          </button>
        </li>
      </menu>
      <dl>
        <dt>This visit's data</dt>
        <dd>{data}</dd>
        <dt>Loads started</dt>
        <dd>{loads}</dd>
        <dt>Draws</dt>
        <dd>{draws}</dd>
      </dl>
      <p>
        Draw again: no new load. Open another page in "Try it": a new visit, so
        a new load.
      </p>
    </section>
  );
}
