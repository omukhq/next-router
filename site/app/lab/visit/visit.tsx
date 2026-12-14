'use client';

import { perVisit } from '@omuk/next-router';
import { use, useState } from 'react';

const visitLoad = perVisit<string>();
let starts = 0;

function loadNote() {
  starts += 1;
  const count = starts;
  return new Promise<string>((resolve) =>
    setTimeout(() => resolve(`load number ${count}`), 300),
  );
}

/** A page's load through perVisit: once for each visit, not on each draw. */
export function Visit() {
  const note = use(visitLoad('note', loadNote));
  const [draws, setDraws] = useState(0);
  return (
    <>
      <h1>perVisit</h1>
      <p>
        Data: <output id="note">{note}</output>, loads started:{' '}
        <output id="starts">{starts}</output>, extra draws:{' '}
        <output id="draws">{draws}</output>
      </p>
      <button type="button" onClick={() => setDraws((n) => n + 1)}>
        Draw again (no new load)
      </button>
    </>
  );
}
