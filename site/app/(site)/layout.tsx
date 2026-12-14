import { Link } from '@omuk/next-router';
import type { ReactNode } from 'react';
import { CopyButton } from '@/components/copy-button';
import { SiteNav } from '@/components/site-nav';
import { StarLink } from '@/components/star-link';

const INSTALL = 'bun add @omuk/next-router';

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="top">
        <Link className="brand" href="/" scroll={false}>
          @omuk/next-router
        </Link>
        <SiteNav>
          <StarLink />
        </SiteNav>
        <p className="install">
          <code>{INSTALL}</code>
          <CopyButton text={INSTALL} />
        </p>
      </header>
      {children}
      <footer className="site">
        <span>MIT licence</span>
        <a href="https://github.com/omukhq/next-router">GitHub</a>
        <a href="https://www.npmjs.com/package/@omuk/next-router">npm</a>
        <Link href="/lab">Test pages</Link>
        <span>For Next.js 16.5 and React 19.2</span>
      </footer>
    </>
  );
}
