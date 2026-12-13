import { Link, ProgressBar } from 'omuk-next-router';
import type { ReactNode } from 'react';
import { EventLog } from './event-log';
import './style.css';
import { Toasts } from './toasts';

export const metadata = { title: 'omuk-next-router test app' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ProgressBar />
        <header>
          <nav aria-label="Pages">
            <Link href="/">Home</Link>
            <Link href="/slow">Slow page (1.5 s)</Link>
            <Link href="/products">Products</Link>
            <Link href="/moves">Moves</Link>
            <Link href="/visit">perVisit</Link>
            <Link href="/old">Old address (redirects)</Link>
            <a href="/slow">Plain a to slow</a>
          </nav>
        </header>
        <main>{children}</main>
        <EventLog />
        <Toasts />
      </body>
    </html>
  );
}
