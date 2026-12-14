'use client';

// Plain code with no component: the routerEvents export, not the hook.
import { routerEvents } from '@omuk/next-router';

export const analytics = { pages: [] as string[] };

routerEvents.on('routeChangeComplete', (url) => {
  analytics.pages.push(new URL(url).pathname);
});
