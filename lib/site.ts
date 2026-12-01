export const SITE = {
  name: 'Krok Labs',
  title: 'Krok Labs — DeFi liquidation analytics',
  // Single switch for the public base URL (canonical, sitemap, OG, JSON-LD). Override with env SITE_URL.
  url: (process.env.SITE_URL || 'https://defi-keeper-analytics.vercel.app').replace(/\/$/, ''),
  description:
    'Independent analytics on DeFi liquidation and keeper markets: who wins liquidations, market-wide money per protocol and chain, and live liquidation data.',
  asOf: '2026-12-01',
  repo: 'https://github.com/tubloko/defi-liquidation-bots',
  github: 'https://github.com/tubloko',
  x: 'https://x.com/RuslanS86383',
  xHandle: '@RuslanS86383',
  author: 'Krok Labs',
  siteRepo: 'https://github.com/tubloko/defi-keeper-analytics',
  formspree: 'https://formspree.io/f/mdegqonp',
};

export const abs = (p: string) => `${SITE.url}${p.startsWith('/') ? p : `/${p}`}`;

export function pageMeta({
  title,
  description,
  path,
  type = 'website',
}: {
  title: string;
  description: string;
  path: string;
  type?: 'website' | 'article';
}) {
  // Main section pages get their generated OG image from opengraph-image.tsx; deeper pages reuse the section image.
  const own = ['/', '/board/', '/live/', '/reports/'].includes(path);
  const section = ['/board/', '/live/', '/reports/'].find((p) => path.startsWith(p)) || '/';
  const images = own ? undefined : [{ url: abs(`${section}opengraph-image`), width: 1200, height: 630, alt: title }];
  return {
    title,
    description,
    alternates: { canonical: abs(path) },
    openGraph: { title, description, url: abs(path), siteName: SITE.name, type, locale: 'en_US', ...(images ? { images } : {}) },
    twitter: {
      card: 'summary_large_image' as const,
      title,
      description,
      site: SITE.xHandle,
      creator: SITE.xHandle,
      ...(images ? { images: images.map((i) => i.url) } : {}),
    },
  };
}

export const fmtUsd = (v: number | null | undefined) =>
  v == null || !Number.isFinite(v)
    ? '—'
    : v !== 0 && Math.abs(v) < 0.01
      ? '<$0.01'
    : Math.abs(v) >= 1e6
      ? `$${(v / 1e6).toFixed(2)}M`
      : Math.abs(v) >= 1e4
        ? `$${(v / 1e3).toFixed(1)}k`
        : `$${v.toLocaleString('en-US', { maximumFractionDigits: Math.abs(v) < 100 ? 2 : 0 })}`;

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const fmtTime = (iso: string | null) => (iso ? iso.replace('T', ' ').slice(0, 16) + ' UTC' : 'not yet collected');
