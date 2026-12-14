'use client';

import { Link, usePathname } from '@omuk/next-router';
import type { ReactNode } from 'react';
import { listenForCopy } from '@/lib/copy-code';

// The code blocks' copy buttons: one listener, on every page of the site.
listenForCopy();

/**
 * The site's main links. API is current on the API reference, Docs on the
 * other docs pages.
 * `children` come last: the server's star link.
 */
export function SiteNav({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const inApi = pathname === '/docs/api';
  const inDocs = pathname.startsWith('/docs') && !inApi;
  return (
    <nav aria-label="Site">
      <Link href="/#demos">Demos</Link>
      <Link href="/docs" aria-current={inDocs ? 'page' : undefined}>
        Docs
      </Link>
      <Link href="/docs/api" aria-current={inApi ? 'page' : undefined}>
        API
      </Link>
      {children}
    </nav>
  );
}
