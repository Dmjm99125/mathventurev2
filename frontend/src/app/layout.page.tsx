import type { Metadata, Viewport } from 'next';

import '../index.css';
import { NextClientApp } from './next-client-app';

export const metadata: Metadata = {
  title: 'MathVenture',
  description: 'MathVenture — A fun and educational math learning platform.',
  robots: { index: true, follow: true },
  icons: { icon: '/favicon.svg' },
  manifest: '/manifest.webmanifest',
  openGraph: {
    title: 'MathVenture',
    description: 'MathVenture — A fun and educational math learning platform.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MathVenture',
    description: 'MathVenture — A fun and educational math learning platform.',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  interactiveWidget: 'resizes-content',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <NextClientApp />
      </body>
    </html>
  );
}
