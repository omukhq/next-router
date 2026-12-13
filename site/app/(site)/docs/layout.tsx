import type { ReactNode } from 'react';
import { DocsNav } from '@/components/docs-nav';
import { DOC_PAGES, docPage } from '@/lib/docs';

export default function DocsLayout({ children }: { children: ReactNode }) {
  const pages = DOC_PAGES.map((page) => ({
    ...page,
    headings: docPage(page.slug).headings,
  }));
  return (
    <main className="site docs">
      <DocsNav pages={pages} />
      {children}
    </main>
  );
}
