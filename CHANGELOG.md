# Changelog

## [0.1.1] - 2026-12-16

### Changed

- The npm page's homepage link carries `utm_source=npm`, so the site's stats count visits from npm.

## [0.1.0] - 2026-12-14

### Added

- `<ProgressBar />`: a thin bar at the window's top while a page move runs. Put it first in `<body>` of the root layout.
- `Link`: Next's `Link`, typed by Next's typed routes, which starts the bar. `onRouteChangeStart`,
  `onRouteChangeComplete` and `onRouteChangeError` run for the link's own move.
- `@omuk/next-router/instrumentation`: `onRouterTransitionStart` for the app's `instrumentation-client.ts`. A page that
  redirects then completes on its target, and moves that Next starts by itself get the bar and the events.
- `useRouter()`: `push`, `replace` (both give `'completed' | 'cancelled' | 'timedout'`), `back(fallback)`, `refresh`,
  `prefetch`, `setParams` and `events` (`routeChangeStart`, `routeChangeComplete`, `routeChangeError`).
- `useSearchParams(schema?)` and `parseSearchParams(schema, params)`: the search part as an object, typed by any
  Standard Schema.
- `routerEvents`: the same events as `useRouter().events`, for code with no component (analytics, a log).
- `perVisit()`: a page's load, once for each visit.
- `usePathname` and `useParams`, passed on from Next.
- `biome/next-router.grit`: a Biome plugin that refuses Next's own `Link` and router hooks.
