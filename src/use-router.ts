'use client';

import * as nav from 'next/navigation';
import { useMemo } from 'react';
import { createRouter, type Router } from './router';

/** Next's router, with moves that show the bar and tell when they end. The same object on each draw. */
export function useRouter(): Router {
  const next = nav.useRouter();
  return useMemo(() => createRouter(next), [next]);
}
