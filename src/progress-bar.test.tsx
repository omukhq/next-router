// <ProgressBar /> in a real React tree (happy-dom), with Next's
// usePathname replaced: a move is complete only when React commits the new
// page; the bar shows while it waits; a page drawn after the bar reads the
// new visit; and perVisit starts a page's load once for each visit.

import { afterEach, expect, mock, test } from 'bun:test';
import type { ReactNode } from 'react';

let path = '/start';
mock.module('next/navigation', () => ({
  usePathname: () => path,
  useRouter: () => ({}),
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({}),
}));

const { act } = await import('react');
const { createRoot } = await import('react-dom/client');
const { ProgressBar } = await import('./progress-bar');
const { browserMoves, startMove } = await import('./moves');
const { perVisit } = await import('./per-visit');

let root: ReturnType<typeof createRoot> | null = null;
afterEach(async () => {
  const done = root;
  root = null;
  await act(async () => done?.unmount());
  document.body.innerHTML = '';
});

async function draw(node: ReactNode) {
  if (!root) {
    const host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
  }
  const current = root;
  await act(async () => current.render(node));
}

function moveTo(next: string) {
  path = next;
  window.history.pushState(null, '', next);
}

test('a move is complete when React commits the new page, and the bar shows meanwhile', async () => {
  await draw(<ProgressBar />);
  let done = Promise.resolve('cancelled');
  await act(async () => {
    done = startMove('/next', () => {});
  });
  expect(document.querySelector('progress')).not.toBeNull();
  moveTo('/next');
  await draw(<ProgressBar />);
  expect(await done).toBe('completed');
});

test('a page after the bar reads the new visit; perVisit loads once for each visit', async () => {
  const visitLoad = perVisit<string>();
  let starts = 0;
  const seen: number[] = [];
  function Page() {
    seen.push(browserMoves()?.visit() ?? 0);
    void visitLoad('page', async () => {
      starts += 1;
      return 'loaded';
    });
    return null;
  }
  function Layout() {
    return (
      <>
        <ProgressBar />
        <Page />
      </>
    );
  }
  await draw(<Layout />);
  await draw(<Layout />);
  expect(starts).toBe(1);
  const before = seen.at(-1) ?? 0;
  moveTo('/elsewhere');
  await draw(<Layout />);
  expect(seen.at(-1)).toBe(before + 1);
  expect(starts).toBe(2);
});

test('two bars give a warning in development', async () => {
  const warn = console.warn;
  const warnings: unknown[] = [];
  console.warn = (message: unknown) => warnings.push(message);
  try {
    await draw(
      <>
        <ProgressBar />
        <ProgressBar />
      </>,
    );
  } finally {
    console.warn = warn;
  }
  expect(String(warnings[0])).toContain('more than one <ProgressBar />');
});
