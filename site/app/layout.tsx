import type { Metadata } from 'next';
import { Overpass, Overpass_Mono } from 'next/font/google';
import { ProgressBar } from 'omuk-next-router';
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
      'omuk-next-router: a progress bar, router events and typed search params for Next.js',
    template: '%s: omuk-next-router',
  },
  description:
    'A progress bar, router events and typed search params for the Next.js App Router. push waits for the new page and tells you how the move ended.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${overpass.variable} ${overpassMono.variable}`}>
      <body>
        <ProgressBar />
        {children}
      </body>
    </html>
  );
}
