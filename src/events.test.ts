// The events' listening rules: a handler goes with off(), with its signal,
// or after one run with once; and an event reaches handlers only after the
// current task (a microtask), never in the middle of React's commit.

import { expect, test } from 'bun:test';
import { createEvents } from './events';

function tick() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

test('an event reaches its handlers in a microtask, not at once', async () => {
  const events = createEvents();
  const seen: string[] = [];
  events.on('routeChangeStart', (url) => seen.push(url));
  events.emit('routeChangeStart', '/a', { searchOnly: false });
  expect(seen).toEqual([]);
  await tick();
  expect(seen).toEqual(['/a']);
});

test('off, a signal and once each stop a handler', async () => {
  const events = createEvents();
  const seen: string[] = [];
  function byOff(url: string) {
    seen.push(`off ${url}`);
  }
  const stop = new AbortController();
  events.on('routeChangeComplete', byOff);
  events.on('routeChangeComplete', (url) => seen.push(`signal ${url}`), {
    signal: stop.signal,
  });
  events.on('routeChangeComplete', (url) => seen.push(`once ${url}`), {
    once: true,
  });
  events.emit('routeChangeComplete', '/a', { searchOnly: false });
  await tick();
  events.off('routeChangeComplete', byOff);
  stop.abort();
  events.emit('routeChangeComplete', '/b', { searchOnly: false });
  await tick();
  expect(seen).toEqual(['off /a', 'signal /a', 'once /a']);
});
