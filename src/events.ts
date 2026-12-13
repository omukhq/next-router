// Router events, as the old Next.js router had them (router.events), for
// code outside React: analytics, a log. A component reads usePathname()
// instead. Each event goes out in a microtask, after React's commit, so a
// listener never sees a page half drawn.

/** What changed: only the search part (or the `#` part), or the path too. */
export type RouteChange = { searchOnly: boolean };

/** Why a move ended without its page. */
export class RouteChangeError extends Error {
  /** A new move started first. */
  readonly cancelled: boolean;
  /** No page came in time (15 s). */
  readonly timeout: boolean;

  constructor(reason: 'cancelled' | 'timeout', url: string) {
    super(
      reason === 'cancelled'
        ? `The move to ${url} was cancelled: a new move started first.`
        : `The move to ${url} took too long: no page came.`,
    );
    this.name = 'RouteChangeError';
    this.cancelled = reason === 'cancelled';
    this.timeout = reason === 'timeout';
  }
}

export type RouterEventMap = {
  routeChangeStart: [url: string, change: RouteChange];
  routeChangeComplete: [url: string, change: RouteChange];
  routeChangeError: [error: RouteChangeError, url: string];
};

export type RouterEventName = keyof RouterEventMap;

export type RouterEventHandler<Name extends RouterEventName> = (
  ...args: RouterEventMap[Name]
) => void;

export type ListenOptions = {
  /** Stops the handler when the signal aborts. */
  signal?: AbortSignal;
  /** Stops the handler after its first run. */
  once?: boolean;
};

export interface RouterEvents {
  on<Name extends RouterEventName>(
    name: Name,
    handler: RouterEventHandler<Name>,
    options?: ListenOptions,
  ): void;
  off<Name extends RouterEventName>(
    name: Name,
    handler: RouterEventHandler<Name>,
  ): void;
}

/** The events and the way to send them (the sender stays inside the package). */
export type EventHub = RouterEvents & {
  emit<Name extends RouterEventName>(
    name: Name,
    ...args: RouterEventMap[Name]
  ): void;
};

export function createEvents(): EventHub {
  /** Each handler's runner, keyed by the handler (off() finds it). */
  const handlers = new Map<
    RouterEventName,
    Map<object, (...args: unknown[]) => void>
  >();

  function listFor(name: RouterEventName) {
    let list = handlers.get(name);
    if (!list) {
      list = new Map();
      handlers.set(name, list);
    }
    return list;
  }

  function off<Name extends RouterEventName>(
    name: Name,
    handler: RouterEventHandler<Name>,
  ) {
    handlers.get(name)?.delete(handler);
  }

  function on<Name extends RouterEventName>(
    name: Name,
    handler: RouterEventHandler<Name>,
    options: ListenOptions = {},
  ) {
    const { signal, once } = options;
    if (signal?.aborted) return;
    function run(...args: unknown[]) {
      if (once) off(name, handler);
      Reflect.apply(handler, undefined, args);
    }
    listFor(name).set(handler, run);
    signal?.addEventListener('abort', () => off(name, handler), {
      once: true,
    });
  }

  function emit<Name extends RouterEventName>(
    name: Name,
    ...args: RouterEventMap[Name]
  ) {
    queueMicrotask(() => {
      for (const run of [...(handlers.get(name)?.values() ?? [])]) {
        run(...args);
      }
    });
  }

  return { on, off, emit };
}
