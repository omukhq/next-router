# omuk-next-router

A progress bar, router events and typed search params for the Next.js App Router (Next 16.5 and later, React 19.2
and later). One import for every router part of an app.

```sh
bun add omuk-next-router
```

The package ships TypeScript source. Add it to `transpilePackages` in `next.config.ts`:

```ts
const config: NextConfig = { transpilePackages: ['omuk-next-router'] };
```

## Use

```tsx
import {
  Link, ProgressBar, perVisit, useParams, usePathname, useRouter, useSearchParams,
} from 'omuk-next-router';

// Root layout: one, first in <body>, before the pages.
<body>
  <ProgressBar />
  {children}
</body>

<Link href={`/d/${doc.slug}`}>{doc.title}</Link>   // Next's typed routes

const router = useRouter();
const result = await router.push('/docs');      // 'complete' | 'cancelled' | 'timeout'
router.back('/new');                            // no move since the page loaded: opens '/new'
router.setParams({ page: 2, q: null });         // null removes a key; calls in a row add up

useSearchParams();                              // { page: '2' }
useSearchParams(MembersSearch);                 // { page: 2 }, by any Standard Schema (Zod, Valibot …)

const visitLoad = perVisit<void>();             // a page's load, once for each visit
```

## When a move is complete

A move is complete when React commits the new page's first frame. With a `loading.tsx` or a `<Suspense>` boundary,
that first frame is the skeleton.

| Case | Bar | `push` gives |
|---|---|---|
| A move to a new path | Yes, until the new page is committed | `'complete'` |
| A redirect, to another path or back to the same path | Ends when the move is complete | `'complete'` |
| A move to the current address | No | `'complete'` at once |
| Only the search part changes (`setParams`) | No | `'complete'` at once |
| Back or Forward | No | (no promise) |
| A new move starts first | Ends | `'cancelled'` |
| No page in 15 s | Ends | `'timeout'` |

`<ProgressBar />` must come before `{children}`: React draws in tree order, so it notes the new path before a page
reads the visit count. After the pages, `perVisit` counts one step late.

## Search params

`useSearchParams(schema)` and `parseSearchParams(schema, searchParams)` (on the server) follow the same rules:

1. A key that shows once gives a string, two or more times an array. An empty value is left out.
2. A key that fails is left out, and the schema checks again (a default then applies).
3. If it still fails, the value for `{}`. A schema must accept `{}`: in development, the hook checks it once.

Define the schema outside the component. A schema that checks with a promise is refused.

## Events

For code outside React (analytics). A component reads `usePathname()` instead.

```ts
const stop = new AbortController();
router.events.on('routeChangeComplete', (url, { searchOnly }) => track(url), { signal: stop.signal });
```

`routeChangeStart(url, { searchOnly })`, `routeChangeComplete(url, { searchOnly })`, `routeChangeError(error, url)`
(`error.cancelled` or `error.timeout`). Events go out in a microtask, after React's commit.

## The bar's look

```css
:root {
  --omuk-progress-bar-color: oklch(60% 0.2 260); /* default: --color-accent, then the text colour */
  --omuk-progress-bar-height: 3px;               /* default: 2px */
}
```

## Lint rule

A Biome plugin refuses `next/link` and `useRouter`, `usePathname`, `useParams` and `useSearchParams` from
`next/navigation`:

```json
{ "plugins": ["./node_modules/omuk-next-router/biome/next-router.grit"] }
```

## Browsers

Every move works in every browser. The Navigation API (Baseline since January 2026) adds one case: a redirect back to
the same path. Without it, that move ends by the 15 s timeout.
