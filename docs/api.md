# API reference

Everything comes from one import:

```ts
import {
  Link, ProgressBar, parseSearchParams, perVisit, useParams, usePathname, useRouter, useSearchParams,
} from '@omuk/next-router';
```

## `<ProgressBar />`

The bar at the window's top while a page move runs, and the package's watch on the page: when a new page is
committed, and the visit count.

```tsx
<body>
  <ProgressBar />
  {children}
</body>
```

| Prop | Type | Default | What it does |
|---|---|---|---|
| `label` | `string` | `'Loading'` | The bar's name for a screen reader. |
| `className` | `string` | | Added to the bar's own class (`omuk-progress-bar`). |

- Put it first in `<body>` of the root layout, before `{children}`. After the pages, `perVisit` counts one step late.
- Use one only. A second one gives a warning in development.

| Case | Bar |
|---|---|
| A move to a new path (`Link`, `push`, `replace`) | Yes, until the new page is committed |
| A redirect, to another path or back to the same path | Ends when the move is complete |
| A move to the current address | No |
| Only the search part or the `#` part changes | No (the part that shows the data shows its own pending state) |
| Back or Forward | No |
| A plain `<a>` | No (the browser shows its own sign) |
| No page in 15 s | Ends |

The bar shows after 150 ms, so a fast move shows nothing. It starts at 10% and creeps toward 90%. At the end, it
fills, stays 200 ms, and fades in 200 ms.

## `Link`

Next's `Link`, which starts the bar.

```tsx
<Link href={`/products/${product.id}`}>{product.name}</Link>
<Link href="/help" prefetch={false} replace scroll={false}>Help</Link>
```

- `href` is Next's typed `Route` (with `typedRoutes: true`, only the app's routes pass).
- It takes every prop of `<a>`, and Next's `prefetch`, `replace`, `scroll`, `onNavigate` and `transitionTypes`.
- The bar starts in Next's `onNavigate`, which Next calls only for a move inside the app: not for a new tab, a click
  with a key held down, or a click already stopped. `event.preventDefault()` in your own `onNavigate` stops the move
  and the bar.

**Its own events.** `onRouteChangeStart`, `onRouteChangeComplete` and `onRouteChangeError` run for this link's move
only, with the same arguments as the [router events](#events), just after the router events' listeners:

```tsx
<Link
  href="/checkout"
  onRouteChangeStart={() => setLeaving(true)}
  onRouteChangeComplete={(url) => analytics.page(url)}
  onRouteChangeError={(error) => error.timedOut && showToast('The page is slow. Try again.')}
>
  Checkout
</Link>
```

After a redirect, `onRouteChangeComplete` gets the final address. A move to the current address runs none of them.

## `useRouter()`

Next's router, with moves that show the bar and tell when they end. The same object on each draw.

```ts
const router = useRouter();
```

### `push(href, options?)` and `replace(href, options?)`

```ts
const result = await router.push('/cart');
const result = await router.replace('/account', { refresh: true });
```

| Option | Type | What it does |
|---|---|---|
| `scroll` | `boolean` | `false` keeps the scroll place (Next's `scroll`). |
| `refresh` | `boolean` | Asks the server for the pages' data again first (a new session, say). |
| `onRouteChangeStart`, `onRouteChangeComplete`, `onRouteChangeError` | the [event](#events) handlers | Run for this move only, as `Link`'s props do. |

```ts
router.push('/orders', {
  onRouteChangeComplete: () => showToast('Order placed'),
  onRouteChangeError: (error) => error.timedOut && showToast('The page is slow. Try again.'),
});
```

The promise never fails. It gives the result:

| Result | When |
|---|---|
| `'completed'` | The new page is committed, whatever its path (a redirect too). A move to the current address, or a move that changes only the search part, gives it at once. |
| `'cancelled'` | A new move started first. |
| `'timedout'` | No page in 15 s. |

"Committed" means React put the new page's first frame on screen. With a `loading.tsx` or a `<Suspense>` boundary,
that first frame is the skeleton.

### `back(fallback)`

```ts
router.back('/products');
```

Goes back if this tab moved since the page loaded. Else it opens `fallback`, so Back never leaves the app (for
example, to the search engine or the sign-in page the person came from).

### `setParams(updates, options?)`

```ts
router.setParams({ page: 2 });            // sets page
router.setParams({ q: 'cat', page: null }); // sets q, removes page
router.setParams({ tab: 'reviews' }, { push: true }); // a new history entry
```

- A value sets the key (`string`, `number` or `boolean`, written as text). `null` removes it.
- It replaces the history entry, unless `push` is true. It does not scroll.
- It calls Next's `replace` (or `push`), so a page that reads its search params on the server gets the new ones.
- Calls in a row add up: Next writes the address only after the next draw, so `setParams` keeps the changes not
  written yet and builds on them.
- While a move to another page is pending, it does nothing and gives `'cancelled'`: the page is leaving, and a new
  move would cancel the page move.
- It gives `'completed'` at once otherwise.

### `refresh()` and `prefetch(href)`

Next's own.

### `events`

The router's events. They work anywhere: in a component, in a click handler, or in plain code with no component.
`router.events` and the `routerEvents` export are the same object, so code outside React uses `routerEvents` (it
cannot call a hook).

```ts
router.events.on(name, handler);                       // until off()
router.events.on(name, handler, { once: true });       // one run
router.events.on(name, handler, { signal });           // until the signal aborts
router.events.off(name, handler);
```

**To show events in a component**, listen in plain code and read the result with `useSyncExternalStore`. No
effect, and the listener never needs a cleanup:

```tsx
'use client';
import { routerEvents } from '@omuk/next-router';
import { useSyncExternalStore } from 'react';

// Plain code: one listener for the whole tab.
let pages = 0;
const listeners = new Set<() => void>();
routerEvents.on('routeChangeComplete', () => {
  pages += 1;
  for (const listener of listeners) listener();
});

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** How many pages the person opened in this tab. */
export function PageCount() {
  const count = useSyncExternalStore(subscribe, () => pages, () => 0);
  return <span>{count}</span>;
}
```

The site's line and its test pages' toasts work this way (`site/components/trip-store.ts`,
`site/app/lab/router-log.ts`).

A listener added in a component's code (an effect, say) stays after the component goes: stop it with `{ signal }`.

**For one move**, give the handlers to that move: `Link`'s props, or the options of `push` and `replace`.

```tsx
<Link href="/orders" onRouteChangeComplete={() => showToast('Order placed')}>Orders</Link>

<button onClick={() => router.push('/orders', { onRouteChangeComplete: () => showToast('Order placed') })}>
  Place order
</button>
```

Or `await router.push()`: it ends at the same moment.

```tsx
<button
  onClick={async () => {
    if ((await router.push('/orders')) === 'completed') showToast('Order placed');
  }}
>
  Place order
</button>
```

**Outside React** (analytics, a log), import `routerEvents` once, in a client file that the app loads:

```ts
'use client';
import { routerEvents } from '@omuk/next-router';

routerEvents.on('routeChangeComplete', (url) => analytics.page(url));
routerEvents.on('routeChangeError', (error, url) => {
  if (error.timedOut) log.warn(`Slow page: ${url}`);
});
```

To know only which page shows, a component reads `usePathname()`: it draws again by itself, with no listener.

| Event | Arguments | When |
|---|---|---|
| `routeChangeStart` | `(url, { searchOnly })` | `push`, `replace`, `setParams`, a `Link` click, Back or Forward |
| `routeChangeComplete` | `(url, { searchOnly })` | The move is complete |
| `routeChangeError` | `(error, url)` | `error.cancelled` (a new move started) or `error.timedOut` (15 s) |

- `url` is the full address. `searchOnly` is true when only the search part (or the `#` part) changed.
- A server redirect: `push('/a')` that the server sends to `/b` gives start `/a` and complete `/b`.
- A page slower than 15 s gives `routeChangeError` (`error.timedOut`), then a late `routeChangeComplete` with no start.
- A move the package did not start (Next's own router, a server action's redirect) gives start and complete together,
  when its page is committed.
- Events go out in a microtask, after React's commit: a handler never sees a page half drawn.

## `useSearchParams(schema?)`

The search part as an object. Needs a `<Suspense>` above it on a prerendered route, as Next's own hook does.

```ts
const plain = useSearchParams();               // { page: '2', q: 'cat' }
const typed = useSearchParams(ProductSearch);  // { page: 2, q: 'cat' }
```

- **No schema:** each key gives its last value, as text. Empty values are left out.
- **A schema:** any [Standard Schema](https://standardschema.dev) (Zod, Valibot, ArkType). It gives the schema's
  output, by the rules of `parseSearchParams` below.
- It gives the same object while the address and the schema stay the same.
- Define the schema outside the component. A schema made in the component is new on each draw; in development, a
  schema that changes between draws gives a warning.
- In development, the hook checks each schema once: it must accept `{}` (an address with no search part). If not, it
  throws at once, so the mistake shows before production.

## `parseSearchParams(schema, searchParams)`

The same rules on the server, so a server page and the browser get the same value.

```tsx
export default async function Page({ searchParams }: PageProps<'/products'>) {
  const search = parseSearchParams(ProductSearch, await searchParams);
  // …
}
```

It takes Next's server `searchParams` object or a `URLSearchParams`.

1. The schema gets this input: a key that shows once gives a string; a key that shows two or more times gives an
   array (`?tag=a&tag=b` → `['a', 'b']`). An empty value is left out.
2. If the schema passes, it gives the schema's output.
3. If keys fail, it leaves out each key that an issue names and checks again, so a schema default applies. A
   hand-edited link still opens the page.
4. If it still fails (a rule on the whole object), it gives the output for `{}`. If `{}` fails too, it throws.

A schema that checks with a promise (async) is refused.

An example schema with Zod:

```ts
import * as z from 'zod';

export const ProductSearch = z.object({
  page: z.coerce.number().int().positive().default(1),
  q: z.string().optional(),
  sort: z.enum(['newest', 'price', 'rating']).default('newest'),
});
```

## `perVisit<T>()`

A page's load that runs once for each visit, however often the page draws meanwhile.

```tsx
const visitLoad = perVisit<void>(); // outside the component

function Orders() {
  use(visitLoad('orders', () => loadOrders()));
  // …
}
```

- `use()` waits on a promise, and a page draws again on each state change. Without `perVisit`, each draw would start
  the load again.
- The same visit gets the same promise. A new visit (another path, or back to this one later) starts the load again,
  so the data is fresh.
- The key splits loads inside one visit: a new key starts a new load.
- On the server, each call starts its load: the server keeps nothing between requests.

## `usePathname()` and `useParams()`

Next's own hooks, passed on unchanged, so every router part comes from one import.

## Types

| Type | What it is |
|---|---|
| `Router` | What `useRouter()` gives. |
| `MoveResult` | `'completed' \| 'cancelled' \| 'timedout'` |
| `MoveOptions` | `push` and `replace` options. |
| `SetParamsOptions` | `setParams` options. |
| `SearchUpdates` | `setParams` updates. |
| `LinkProps<T>` | `Link`'s props. |
| `RouterEvents`, `RouterEventMap`, `RouterEventName`, `ListenOptions`, `RouteChange` | The events (`routerEvents` is a `RouterEvents`). |
| `RouteChangeError` | The error of `routeChangeError` (a class). |
| `StandardSchemaV1`, `SchemaOutput<S>`, `SearchSource` | The search params. |
