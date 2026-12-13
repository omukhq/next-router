// The moves' rules, with a fake window: when a move is complete, cancelled
// or timed out; the redirect back to the same path; search-only moves with
// and without the Navigation API; Back and Forward; the visit count; and
// setParams's kept changes. A wrong rule here leaves the bar stuck, ends a
// wait early, or loses a filter: nothing on screen says so.

import { expect, test } from 'bun:test';
import { createBar } from './bar';
import { createEvents, type RouterEventName } from './events';
import { createMoves, type Host, listen } from './moves';

function setup(options: { navigation?: boolean; timeoutMs?: number } = {}) {
  const url = new URL('https://app.test/a');
  const popstate: Array<() => void> = [];
  const navigation =
    options.navigation === false ? undefined : new EventTarget();
  const host: Host = {
    location: {
      get href() {
        return url.href;
      },
      get pathname() {
        return url.pathname;
      },
      get search() {
        return url.search;
      },
    },
    addEventListener(_type, listener) {
      popstate.push(listener);
    },
    navigation,
  };
  const events = createEvents();
  const bar = createBar();
  const moves = createMoves(host, events, bar, options.timeoutMs);
  listen(host, moves);
  const log: string[] = [];
  for (const name of [
    'routeChangeStart',
    'routeChangeComplete',
    'routeChangeError',
  ] satisfies RouterEventName[]) {
    events.on(name, (first: unknown, second: unknown) => {
      const where = new URL(String(typeof first === 'string' ? first : second));
      log.push(`${name} ${where.pathname}${where.search}`);
    });
  }
  /** Next writes the history (pushState): the address and the event. */
  function write(href: string) {
    const next = new URL(href, url);
    url.href = next.href;
    navigation?.dispatchEvent(new Event('currententrychange'));
  }
  /** Back or Forward. */
  function traverse(href: string) {
    const next = new URL(href, url);
    if (navigation) {
      const event = Object.assign(new Event('navigate'), {
        navigationType: 'traverse',
        destination: { url: next.href, sameDocument: true },
      });
      navigation.dispatchEvent(event);
      url.href = next.href;
      navigation.dispatchEvent(new Event('currententrychange'));
    } else {
      url.href = next.href;
      for (const listener of popstate) listener();
    }
  }
  /** Next's own replace (a page's redirect): a navigate event, then the write. */
  function redirect(href: string) {
    const next = new URL(href, url);
    navigation?.dispatchEvent(
      Object.assign(new Event('navigate'), {
        navigationType: 'replace',
        destination: { url: next.href, sameDocument: true },
      }),
    );
    write(href);
  }
  return { moves, bar, log, write, traverse, redirect };
}

/** Waits until the moves' MessageChannel steps (afterReactWork) are done. */
function tick() {
  return new Promise((resolve) => setTimeout(resolve, 10));
}

test('a move to a new path is complete when the page is committed', async () => {
  const { moves, bar, log, write } = setup();
  const done = moves.start('/b', () => {});
  expect(bar.progress()).toBe(0.1);
  write('/b');
  moves.committed('/b');
  expect(await done).toBe('completed');
  await tick();
  expect(log).toEqual(['routeChangeStart /b', 'routeChangeComplete /b']);
  expect(bar.progress()).toBeNull();
});

test('a redirect to another path completes there', async () => {
  const { moves, log, write } = setup();
  const done = moves.start('/b', () => {});
  write('/c');
  moves.committed('/c');
  expect(await done).toBe('completed');
  await tick();
  expect(log).toEqual(['routeChangeStart /b', 'routeChangeComplete /c']);
});

test('a redirect back to the same path completes at the history write', async () => {
  const { moves, log, write } = setup();
  const done = moves.start('/b', () => {});
  // The server sends /b back to /a: the path stays, no Fragment changes.
  write('/a');
  expect(await done).toBe('completed');
  await tick();
  expect(log).toEqual(['routeChangeStart /b', 'routeChangeComplete /a']);
});

test('a page that redirects commits its own address first; the move completes on the target', async () => {
  const { moves, log, write, redirect } = setup();
  let result = '';
  const done = moves.start('/bounce', () => {});
  void done.then((value) => {
    result = value;
  });
  // Next commits /bounce, then replaces it with /c in the same task.
  write('/bounce');
  moves.committed('/bounce');
  redirect('/c');
  moves.committed('/c');
  await tick();
  expect(result).toBe('completed');
  expect(log).toEqual(['routeChangeStart /bounce', 'routeChangeComplete /c']);
});

test('with the instrumentation hook, a redirect slower than the commit still completes on the target', async () => {
  const { moves, log, write, bar } = setup({ navigation: false });
  const done = moves.start('/old', () => {});
  write('/old');
  moves.committed('/old');
  // Next's redirect boundary, in an effect: the hook sees its move first.
  moves.transitionStarted('/products', 'replace');
  await tick();
  expect(bar.progress()).not.toBeNull();
  write('/products');
  moves.committed('/products');
  expect(await done).toBe('completed');
  await tick();
  expect(log).toEqual([
    'routeChangeStart /old',
    'routeChangeComplete /products',
  ]);
});

test('with the instrumentation hook, a move Next starts by itself gets the bar and the events', async () => {
  const { moves, log, write, bar } = setup();
  // Our own move: the hook sees it too, and does nothing more.
  void moves.start('/b', () => moves.transitionStarted('/b', 'push'));
  write('/b');
  moves.committed('/b');
  await tick();
  // Next's own Link, with no package call.
  moves.transitionStarted('/c', 'push');
  expect(bar.progress()).toBe(0.1);
  write('/c');
  moves.committed('/c');
  await tick();
  expect(log).toEqual([
    'routeChangeStart /b',
    'routeChangeComplete /b',
    'routeChangeStart /c',
    'routeChangeComplete /c',
  ]);
});

test("with the instrumentation hook, Next's report of our own search-only move adds no second start", async () => {
  const { moves, log, write } = setup();
  const first = moves.searchWith({ q: 'cat' });
  const second = moves.searchWith({ tag: 'red' });
  void moves.start(
    first ?? '',
    () => moves.transitionStarted(first ?? '', 'replace'),
    {
      fromParams: true,
    },
  );
  void moves.start(
    second ?? '',
    () => moves.transitionStarted(second ?? '', 'replace'),
    {
      fromParams: true,
    },
  );
  // The kept changes stay: the two calls add up.
  expect(second).toBe('/a?q=cat&tag=red');
  write('/a?q=cat&tag=red');
  await tick();
  expect(log).toEqual([
    'routeChangeStart /a?q=cat',
    'routeChangeStart /a?q=cat&tag=red',
    'routeChangeComplete /a?q=cat&tag=red',
  ]);
});

test('a new move just after a page committed: the first is complete, not cancelled', async () => {
  const { moves, write } = setup();
  const first = moves.start('/b', () => {});
  write('/b');
  moves.committed('/b');
  void moves.start('/c', () => {});
  expect(await first).toBe('completed');
});

test('without the Navigation API, a new path still completes by the commit', async () => {
  const { moves, write } = setup({ navigation: false });
  const done = moves.start('/b', () => {});
  write('/b');
  moves.committed('/b');
  expect(await done).toBe('completed');
});

test("a move's own handlers (Link's props) run for that move only, after the listeners", async () => {
  const { moves, log, write } = setup();
  function own(name: string) {
    return (first: unknown) => {
      const url =
        first instanceof Error ? 'error' : new URL(String(first)).pathname;
      log.push(`own ${name} ${url}`);
    };
  }
  const on = {
    onRouteChangeStart: own('start'),
    onRouteChangeComplete: own('complete'),
    onRouteChangeError: own('error'),
  };
  // Cancelled by a move with no handlers: only its error is its own.
  void moves.start('/b', () => {}, { on });
  void moves.start('/c', () => {});
  write('/c');
  moves.committed('/c');
  await tick();
  void moves.start('/d', () => {}, { on });
  write('/d');
  moves.committed('/d');
  await tick();
  expect(log).toEqual([
    'routeChangeStart /b',
    'own start /b',
    'routeChangeError /b',
    'own error error',
    'routeChangeStart /c',
    'routeChangeComplete /c',
    'routeChangeStart /d',
    'own start /d',
    'routeChangeComplete /d',
    'own complete /d',
  ]);
});

test('a new move cancels the pending one', async () => {
  const { moves, log, write } = setup();
  const first = moves.start('/b', () => {});
  const second = moves.start('/c', () => {});
  expect(await first).toBe('cancelled');
  write('/c');
  moves.committed('/c');
  expect(await second).toBe('completed');
  await tick();
  expect(log).toEqual([
    'routeChangeStart /b',
    'routeChangeError /b',
    'routeChangeStart /c',
    'routeChangeComplete /c',
  ]);
});

test('a move back to the current address cancels the pending one', async () => {
  const { moves, log } = setup();
  const first = moves.start('/b', () => {});
  expect(await moves.start('/a', () => {})).toBe('completed');
  expect(await first).toBe('cancelled');
  await tick();
  expect(log).toEqual(['routeChangeStart /b', 'routeChangeError /b']);
});

test('a move with no page times out; its late page completes with no start', async () => {
  const { moves, bar, log, write } = setup({ timeoutMs: 5 });
  expect(await moves.start('/b', () => {})).toBe('timedout');
  expect(bar.progress()).toBeNull();
  write('/b');
  moves.committed('/b');
  await tick();
  expect(log).toEqual([
    'routeChangeStart /b',
    'routeChangeError /b',
    'routeChangeComplete /b',
  ]);
});

test('a move to the current address is complete at once, with no bar and no event', async () => {
  const { moves, bar, log } = setup();
  let ran = false;
  expect(
    await moves.start('/a', () => {
      ran = true;
    }),
  ).toBe('completed');
  expect(ran).toBe(true);
  expect(bar.progress()).toBeNull();
  await tick();
  expect(log).toEqual([]);
});

test('a search-only move is complete at once; its event waits for the history write', async () => {
  const { moves, bar, log, write } = setup();
  expect(await moves.start('/a?page=2', () => {})).toBe('completed');
  expect(bar.progress()).toBeNull();
  await tick();
  expect(log).toEqual(['routeChangeStart /a?page=2']);
  write('/a?page=2');
  await tick();
  expect(log).toEqual([
    'routeChangeStart /a?page=2',
    'routeChangeComplete /a?page=2',
  ]);
});

test('without the Navigation API, a search-only move completes at the call, not by timeout', async () => {
  const { moves, log } = setup({ navigation: false, timeoutMs: 5 });
  expect(await moves.start('/a?page=2', () => {})).toBe('completed');
  await tick();
  expect(log).toEqual([
    'routeChangeStart /a?page=2',
    'routeChangeComplete /a?page=2',
  ]);
});

for (const navigation of [true, false]) {
  test(`Back to another path starts at once and completes at the commit (Navigation API: ${navigation})`, async () => {
    const { moves, bar, log, traverse } = setup({ navigation });
    traverse('/b');
    await tick();
    expect(log).toEqual(['routeChangeStart /b']);
    expect(bar.progress()).toBeNull();
    moves.committed('/b');
    await tick();
    expect(log).toEqual(['routeChangeStart /b', 'routeChangeComplete /b']);
  });
}

test('a move that did not start here gives start and complete at its commit', async () => {
  const { moves, log, write } = setup();
  write('/b');
  moves.committed('/b');
  await tick();
  expect(log).toEqual(['routeChangeStart /b', 'routeChangeComplete /b']);
});

test('a visit counts once for each new path; hasMoved after the first page', () => {
  const { moves } = setup();
  expect(moves.visit()).toBe(1);
  expect(moves.hasMoved()).toBe(false);
  moves.drawing('/a');
  moves.drawing('/a');
  expect(moves.visit()).toBe(1);
  moves.drawing('/b');
  moves.drawing('/b');
  expect(moves.visit()).toBe(2);
  expect(moves.hasMoved()).toBe(true);
  moves.committed('/b');
  moves.drawing('/a');
  expect(moves.visit()).toBe(3);
});

test('while a move is pending, the shown page and the coming one keep their visits', () => {
  const { moves } = setup();
  void moves.start('/b', () => {});
  // The transition draws /b; an urgent update (the bar) draws /a again.
  moves.drawing('/b');
  expect(moves.visit()).toBe(2);
  moves.drawing('/a');
  expect(moves.visit()).toBe(1);
  moves.drawing('/b');
  expect(moves.visit()).toBe(2);
  expect(moves.isLive(1)).toBe(true);
  expect(moves.isLive(2)).toBe(true);
  moves.committed('/b');
  expect(moves.isLive(1)).toBe(false);
  expect(moves.isLive(2)).toBe(true);
});

test('two setParams in a row add up before Next writes the first', () => {
  const { moves } = setup();
  expect(moves.searchWith({ q: 'cat', page: 3 })).toBe('/a?q=cat&page=3');
  // Not written yet: the second builds on the first.
  expect(moves.searchWith({ page: null })).toBe('/a?q=cat');
});

test('the kept changes go at their history write and at a move to another path', () => {
  const { moves, write } = setup();
  moves.searchWith({ q: 'cat' });
  write('/a?q=cat');
  // Written: the next change reads the address.
  write('/a?q=dog');
  expect(moves.searchWith({ page: 2 })).toBe('/a?q=dog&page=2');
  moves.searchWith({ size: 50 });
  write('/b');
  moves.committed('/b');
  expect(moves.searchWith({ page: 2 })).toBe('/b?page=2');
});

test('setParams while a move to another path is pending gives nothing (the page is leaving)', () => {
  const { moves } = setup();
  void moves.start('/b', () => {});
  expect(moves.searchWith({ page: 2 })).toBeNull();
});

test('a cancelled move leaves the visit count alone when its page never draws', async () => {
  const { moves } = setup();
  const first = moves.start('/b', () => {});
  void moves.start('/c', () => {});
  expect(await first).toBe('cancelled');
  moves.drawing('/c');
  expect(moves.visit()).toBe(2);
});
