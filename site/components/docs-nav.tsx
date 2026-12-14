'use client';

import { Link, usePathname } from '@omuk/next-router';
import { useSyncExternalStore } from 'react';
import type { DocHeading, DocPage } from '@/lib/docs';

type NavPage = DocPage & { headings: DocHeading[] };

/** A section is current once its heading is above this part of the window. */
const READ_LINE = 0.25;

/** Scroll, resize and hash changes can change the section being read. */
function subscribe(changed: () => void) {
  window.addEventListener('scroll', changed, { passive: true });
  window.addEventListener('resize', changed);
  window.addEventListener('hashchange', changed);
  return () => {
    window.removeEventListener('scroll', changed);
    window.removeEventListener('resize', changed);
    window.removeEventListener('hashchange', changed);
  };
}

/** The id of the last section heading above the read line, or '' above all. */
function readSection() {
  const line = window.innerHeight * READ_LINE;
  let current = '';
  for (const heading of document.querySelectorAll('.prose h2[id]')) {
    if (heading.getBoundingClientRect().top > line) break;
    current = heading.id;
  }
  return current;
}

function readNoSection() {
  return '';
}

/**
 * The docs menu: each page, and the sections of the open one. The section
 * being read is current; above the first section, the page itself is.
 */
export function DocsNav({ pages }: { pages: NavPage[] }) {
  const pathname = usePathname();
  const section = useSyncExternalStore(subscribe, readSection, readNoSection);
  return (
    <nav aria-label="Docs">
      {pages.map((page) => {
        const shown = pathname === page.href;
        return (
          // A group per page: the arrow opens and closes it; the page's own
          // group opens when the page does. A click on the link opens the
          // page and leaves the group as it is.
          <details key={page.href} open={shown}>
            <summary>
              <h2>
                <Link
                  href={page.href}
                  aria-current={shown ? 'page' : undefined}
                  data-reading={shown && section === '' ? '' : undefined}
                >
                  {page.title}
                </Link>
              </h2>
            </summary>
            <ul>
              {page.headings.map((heading) => (
                <li key={heading.id}>
                  <Link
                    href={`${page.href}#${heading.id}`}
                    aria-current={
                      shown && section === heading.id ? 'location' : undefined
                    }
                  >
                    {heading.text}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        );
      })}
    </nav>
  );
}
