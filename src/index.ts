// @omuk/next-router: every router part of a Next.js app, from one import.
// No 'use client' here: a server page imports parseSearchParams. The
// component and hook files have it.

export { useParams, usePathname } from 'next/navigation';
export {
  type ListenOptions,
  type RouteChange,
  RouteChangeError,
  type RouterEventHandler,
  type RouterEventMap,
  type RouterEventName,
  type RouterEvents,
} from './events';
export { Link, type LinkNavigateEvent, type LinkProps } from './link';
export {
  type MoveHandlers,
  type MoveResult,
  routerEvents,
  type SearchUpdates,
} from './moves';
export { perVisit } from './per-visit';
export { ProgressBar } from './progress-bar';
export type { MoveOptions, Router, SetParamsOptions } from './router';
export {
  parseSearchParams,
  type SchemaOutput,
  type SearchSource,
  type StandardSchemaV1,
} from './search-params';
export { useRouter } from './use-router';
export { useSearchParams } from './use-search-params';
