import { Link } from '@omuk/next-router';
import type { ReactNode } from 'react';
import { EventLog } from './event-log';
import './lab.css';
import { Toasts } from './toasts';

export const metadata = { title: 'Lab: @omuk/next-router' };

/** The test pages: every kind of move, with a log of every router event. */
export default function LabLayout({ children }: { children: ReactNode }) {
  return (
    <div className="lab">
      <header>
        <nav aria-label="Lab pages">
          <Link href="/lab">Lab</Link>
          <Link href="/lab/slow">Slow page (1.5 s)</Link>
          <Link href="/lab/products">Products</Link>
          <Link href="/lab/moves">Moves</Link>
          <Link href="/lab/visit">perVisit</Link>
          <Link href="/lab/old">Old address (redirects)</Link>
          <a href="/lab/slow">Plain a to slow</a>
          <Link href="/">The site</Link>
        </nav>
      </header>
      <main>{children}</main>
      <EventLog />
      <Toasts />
    </div>
  );
}
