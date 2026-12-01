import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import './globals.css';
import { SITE } from '@/lib/site';
import { Container } from '@/components/ui';

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.title, template: `%s | ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  authors: [{ name: SITE.author, url: SITE.github }],
  openGraph: { siteName: SITE.name, type: 'website', locale: 'en_US' },
  twitter: { card: 'summary_large_image', site: SITE.xHandle, creator: SITE.xHandle },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fbfbfa' },
    { media: '(prefers-color-scheme: dark)', color: '#0e1116' },
  ],
};

const NAV = [
  { href: '/live/', label: 'Live' },
  { href: '/board/', label: 'Board' },
  { href: '/reports/', label: 'Reports' },
  { href: '/reports/methodology/', label: 'Method' },
];

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden fill="currentColor">
      <path d="M18.9 2H22l-7.6 8.7L23.3 22h-7l-5.5-7.2L4.5 22H1.4l8.1-9.3L1 2h7.2l5 6.6L18.9 2Zm-1.2 18h1.7L7.4 3.9H5.6L17.7 20Z" />
    </svg>
  );
}
function GhIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden fill="currentColor">
      <path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.8.1-.7.1-.7 1.2.1 1.9 1.2 1.9 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.6 18.3 5 18.3 5c.7 1.7.3 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5Z" />
    </svg>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-card focus:px-3 focus:py-2">
          Skip to content
        </a>
        <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur">
          <Container className="flex h-14 items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-2 font-semibold text-fg hover:no-underline">
              <span className="grid h-7 w-7 place-items-center rounded-md bg-accent text-sm font-bold text-bg" aria-hidden>
                K
              </span>
              <span className="whitespace-nowrap">{SITE.name}</span>
            </Link>
            <nav aria-label="Main" className="flex items-center gap-1 overflow-x-auto text-sm">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="rounded-md px-2.5 py-1.5 text-muted hover:bg-accent-soft hover:text-fg hover:no-underline">
                  {n.label}
                </Link>
              ))}
            </nav>
          </Container>
        </header>
        <main id="main" className="flex-1">
          {children}
        </main>
        <footer className="mt-16 border-t border-line py-8 text-sm text-muted">
          <Container className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p>
                {SITE.name}. All money figures are market-wide estimates, never anyone&apos;s income. Not financial advice.
              </p>
              <p className="mt-1">
                Code under the MIT license. <Link href="/contact/">Contact</Link>
              </p>
            </div>
            <div className="flex items-center gap-3">
              <a href={SITE.x} aria-label="X profile" rel="me noopener" className="text-muted hover:text-fg">
                <XIcon />
              </a>
              <a href={SITE.github} aria-label="GitHub profile" rel="me noopener" className="text-muted hover:text-fg">
                <GhIcon />
              </a>
            </div>
          </Container>
        </footer>
      </body>
    </html>
  );
}
