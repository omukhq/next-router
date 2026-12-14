import { ProgressBar } from '@omuk/next-router';
import type { Metadata } from 'next';
import { Overpass, Overpass_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

const overpass = Overpass({
  subsets: ['latin'],
  weight: ['400', '600', '800', '900'],
  variable: '--font-overpass',
});

const overpassMono = Overpass_Mono({
  subsets: ['latin'],
  weight: ['400', '600'],
  variable: '--font-overpass-mono',
});

export const metadata: Metadata = {
  title: {
    default:
      '@omuk/next-router: a progress bar, router events and typed search params for Next.js',
    template: '%s: @omuk/next-router',
  },
  description:
    'A progress bar, router events and typed search params for the Next.js App Router. push waits for the new page and tells you how the move ended.',
};

/**
 * Visits go to omuk.dev's Umami website, our own server: the stats
 * dashboard (portal.omuk.dev) shows this site under omuk.dev, as one of its
 * hosts. Only the live host counts, not localhost or a test deploy.
 */
const STATS_SCRIPT = 'https://u.omuk.dev/o.js';
const STATS_SITE_ID = 'caaea7fb-725a-4110-89ea-93461b320e08';
const STATS_DOMAIN = 'next-router.omuk.dev';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${overpass.variable} ${overpassMono.variable}`}>
      <body>
        <ProgressBar />
        {children}
        <script
          async
          src={STATS_SCRIPT}
          data-website-id={STATS_SITE_ID}
          data-domains={STATS_DOMAIN}
        />
      </body>
    </html>
  );
}
