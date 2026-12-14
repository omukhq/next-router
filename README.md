# @omuk/next-router

A progress bar, router events and typed search params for the Next.js App Router. One import for every router part
of an app.

- **A progress bar** at the window's top on every page move. One component in the root layout, nothing else.
- **Moves you can wait for.** `await router.push('/cart')` ends when the new page is on screen, and says how it
  ended: `'completed'`, `'cancelled'` or `'timedout'`.
- **Router events** (`routeChangeStart`, `routeChangeComplete`, `routeChangeError`), as the old Pages Router had them,
  in a component or in plain code.
- **Typed search params.** `useSearchParams(schema)` reads the address with any Standard Schema (Zod, Valibot,
  ArkType). `parseSearchParams` uses the same rules on the server.
- **`setParams`**: change the search part in place. Calls in a row add up.
- **`back(fallback)`**: Back, or a page of your choice when the visitor came from another site.
- **`perVisit`**: a page's data load that runs once for each visit, for React's `use()`.
- **Next's typed routes** for `Link`, `push` and `replace`.
- **A lint rule** that keeps Next's own `Link` and router hooks out of the app.

Needs Next.js 16.5 or later (below 17) and React 19.2 or later.

## Install

```sh
bun add @omuk/next-router
# or: npm install @omuk/next-router
```

The package ships TypeScript source. Add it to `transpilePackages` in `next.config.ts`:

```ts
import type { NextConfig } from 'next';

const config: NextConfig = {
  transpilePackages: ['@omuk/next-router'],
  typedRoutes: true, // optional: Link, push and replace then take only the app's routes
};

export default config;
```

## Set up

Put one `<ProgressBar />` in the root layout, **first in `<body>`, before the pages**:

```tsx
// app/layout.tsx
import { ProgressBar } from '@omuk/next-router';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ProgressBar />
        {children}
      </body>
    </html>
  );
}
```

It must come before `{children}`: React draws in tree order, so the bar notes the new path before a page reads the
visit count (`perVisit`). One only: a second one gives a warning in development.

Then pass on Next's report of each move it starts, in `instrumentation-client.ts` at the app's root:

```ts
// instrumentation-client.ts
export { onRouterTransitionStart } from '@omuk/next-router/instrumentation';
```

With it, a page that calls `redirect()` completes its move on the target, not on its own address, and a move that
Next starts by itself (a server action's redirect) gets the bar and the events too. Without it, such a redirect
counts as two moves.

Then import every router part from `@omuk/next-router`, not from `next/link` or `next/navigation`:

```tsx
import {
  Link, perVisit, useParams, usePathname, useRouter, useSearchParams,
} from '@omuk/next-router';
```

`redirect`, `notFound` and the other server parts still come from `next/navigation`.

## Quick look

```tsx
'use client';
import * as z from 'zod';
import { Link, useRouter, useSearchParams } from '@omuk/next-router';

// Outside the component, so it stays the same object
const ProductSearch = z.object({
  page: z.coerce.number().int().positive().default(1),
  sort: z.enum(['newest', 'price']).default('newest'),
});

export function Products({ products }: { products: Product[] }) {
  const router = useRouter();
  // Typed by the schema: page is a number. A bad value (?page=abc) gives the default.
  const { page, sort } = useSearchParams(ProductSearch);

  async function addToCart(product: Product) {
    await saveToCart(product);
    // Ends when the cart page is on screen: 'completed' | 'cancelled' | 'timedout'
    if ((await router.push('/cart')) === 'completed') showToast('Added to your cart');
  }

  return (
    <>
      {/* Change the search part in place; null removes a key */}
      <button onClick={() => router.setParams({ sort: 'price', page: null })}>Sort by price</button>
      {products.map((product) => (
        <article key={product.id}>
          <Link href={`/products/${product.id}`}>{product.name}</Link>
          <button onClick={() => addToCart(product)}>Add</button>
        </article>
      ))}
      <button onClick={() => router.setParams({ page: page + 1 })}>Next page</button>
      {/* Back, or '/' when the visitor came from another site */}
      <button onClick={() => router.back('/')}>Back</button>
    </>
  );
}
```

A component that calls `useSearchParams` needs a `<Suspense>` above it on a prerendered page, as Next's own hook does.
"On screen" means React committed the new page: with a `loading.tsx`, that is its skeleton.

Events for every move, in plain code:

```ts
// analytics.ts: no component, so the export, not the hook. Import this file once
// from a client component (a provider in the root layout, say).
'use client';
import { routerEvents } from '@omuk/next-router';

routerEvents.on('routeChangeComplete', (url) => analytics.page(url));
```

Events for one move: `Link`'s props, or the same names as options of `push` and `replace`:

```tsx
<Link
  href="/checkout"
  onRouteChangeStart={() => setLeaving(true)}
  onRouteChangeComplete={(url) => analytics.page(url)}
  onRouteChangeError={(error) => error.timedOut && showToast('The page is slow. Try again.')}
>
  Checkout
</Link>

router.push('/orders', {
  onRouteChangeComplete: () => showToast('Order placed'),
  onRouteChangeError: (error) => error.timedOut && showToast('The page is slow. Try again.'),
});
```

To show events in a component, read them with `useSyncExternalStore`: no effect needed (see the API reference).

More in the [API reference](docs/api.md#events).

## Documents

- [The progress bar](docs/progress-bar.md): its colour, height, dark mode, Tailwind, your own class, when it shows.
- [API reference](docs/api.md): every export, its options and its results.
- [How it works](docs/how-it-works.md): when a move is complete, the Navigation API, the limits.

## The bar's look

The bar is a `<progress>` fixed at the window's top: it never moves the page. A screen reader hears "Loading". With
reduced motion, it does not slide. Two CSS custom properties change it:

```css
:root {
  --omuk-progress-bar-color: oklch(60% 0.2 260); /* default: var(--color-accent), then the text colour */
  --omuk-progress-bar-height: 3px;               /* default: 2px */
}
```

`<ProgressBar />` puts its own small style in the page (React 19 hoists it once). No CSS import and no Tailwind.
[The progress bar](docs/progress-bar.md) has more: dark mode, Tailwind, your own class, and when it shows.

## Lint rule (Biome)

A Biome plugin refuses `next/link`, and `useRouter`, `usePathname`, `useParams` and `useSearchParams` from
`next/navigation`, so nobody imports Next's own by mistake:

```json
{
  "plugins": ["./node_modules/@omuk/next-router/biome/next-router.grit"]
}
```

It is a plugin, not a `noRestrictedImports` preset: Biome does not merge one rule's options, so an app's own
`noRestrictedImports` would drop a preset's.

## Browsers

Every move works in every browser. The [Navigation API](https://developer.mozilla.org/docs/Web/API/Navigation_API)
(Baseline since January 2026) adds one case: a redirect back to the same path. Without it, that move ends by the 15 s
timeout.

## Development

```sh
bun install
bun run check       # lint, types, tests
bun run site        # the site on http://localhost:4300: demos, docs, test pages at /lab
bun run site:build  # build it
```

Release: set the version in `package.json`, move the changelog's notes under it, commit, then tag `v<version>` and
push the tag. GitHub publishes it to npm (`.github/workflows/publish.yml`, npm Trusted Publishing).

## License

MIT
