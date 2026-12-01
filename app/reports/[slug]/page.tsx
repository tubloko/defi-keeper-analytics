import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AsOf, Breadcrumbs, Container } from '@/components/ui';
import { getReport, getReports } from '@/lib/data';
import { JsonLd } from '@/lib/jsonld';
import { SITE, abs, pageMeta } from '@/lib/site';

export const dynamicParams = false;
export function generateStaticParams() {
  return getReports().map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const r = getReport((await params).slug);
  if (!r) return {};
  const m = pageMeta({ title: r.title, description: r.description, path: `/reports/${r.slug}/`, type: 'article' });
  return { ...m, keywords: r.tags, openGraph: { ...m.openGraph, publishedTime: r.date, authors: [SITE.author] } };
}

export default async function ReportPage({ params }: { params: Promise<{ slug: string }> }) {
  const r = getReport((await params).slug);
  if (!r) notFound();
  const others = getReports().filter((x) => x.slug !== r.slug);
  return (
    <Container>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: r.title,
          description: r.description,
          datePublished: r.date,
          dateModified: SITE.asOf,
          keywords: r.tags.join(', '),
          wordCount: r.words,
          mainEntityOfPage: abs(`/reports/${r.slug}/`),
          author: { '@type': 'Organization', name: SITE.author, url: SITE.url },
          publisher: { '@type': 'Organization', name: SITE.name, url: SITE.url },
          image: abs('/reports/opengraph-image'),
        }}
      />
      <Breadcrumbs items={[{ href: '/', label: 'Home' }, { href: '/reports/', label: 'Reports' }, { label: r.title }]} />
      <article className="pt-8">
        <header className="max-w-3xl">
          <p className="text-sm text-muted">
            <time dateTime={r.date}>{r.date}</time>
          </p>
          <h1 className="mt-2 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{r.title}</h1>
          <p className="mt-3 text-lg text-muted">{r.description}</p>
          <div className="mt-4">
            <AsOf />
          </div>
        </header>
        {r.keyFindings.length > 0 && (
          <aside className="mt-8 max-w-3xl rounded-xl border border-line bg-card p-5" aria-label="Key findings">
            <h2 className="text-sm font-medium uppercase tracking-wider text-accent">Key findings</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              {r.keyFindings.map((k, i) => (
                <li key={i}>{k}</li>
              ))}
            </ul>
          </aside>
        )}
        <div className="prose mt-8" dangerouslySetInnerHTML={{ __html: r.html }} />
        <p className="mt-10 max-w-3xl text-sm text-muted">
          All dollar figures are market-wide (all participants combined) and estimated from on-chain data; they are not anyone&apos;s income
          and not financial advice. See the <Link href="/reports/methodology/">methodology</Link> and the{' '}
          <Link href="/board/">protocol board</Link>.
        </p>
      </article>
      <nav aria-label="More reports" className="mt-12 border-t border-line pt-8">
        <h2 className="text-lg font-semibold">More reports</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {others.map((o) => (
            <li key={o.slug}>
              <Link href={`/reports/${o.slug}/`}>{o.title}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </Container>
  );
}
