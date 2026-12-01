import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AsOf, Breadcrumbs, Container, PageHeader } from '@/components/ui';
import { DailyCharts, LiveAsOf, SourcesTable, TotalsGrid } from '@/components/LiveViews';
import { BOARD, getLiveSources, liveChains, liveUpdatedAt } from '@/lib/data';
import { JsonLd } from '@/lib/jsonld';
import { SITE, abs, pageMeta } from '@/lib/site';

export const dynamicParams = false;
export function generateStaticParams() {
  return liveChains().map((c) => ({ chain: c.toLowerCase() }));
}
const chainName = (slug: string) => liveChains().find((c) => c.toLowerCase() === slug);

export async function generateMetadata({ params }: { params: Promise<{ chain: string }> }) {
  const c = chainName((await params).chain);
  if (!c) return {};
  const protos = getLiveSources()
    .filter((s) => s.chain === c)
    .map((s) => s.protocol)
    .join(', ');
  return pageMeta({
    title: `${c} DeFi Liquidations — Live Totals & Top Liquidators`,
    description: `Live completed liquidations on ${c} (${protos}): daily, weekly and monthly totals and top liquidators. Market-wide, estimated, updated hourly.`,
    path: `/live/chain/${c.toLowerCase()}/`,
  });
}

export default async function ChainPage({ params }: { params: Promise<{ chain: string }> }) {
  const c = chainName((await params).chain);
  if (!c) notFound();
  const sources = getLiveSources().filter((s) => s.chain === c);
  const active = sources.filter((s) => s.phase === 1);
  const updated = liveUpdatedAt(sources);
  const boardRows = BOARD.rows.filter((r) => r.chain === c);
  return (
    <Container>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Dataset',
          name: `Live DeFi liquidations on ${c}`,
          description: `Completed liquidations on ${c}, market-wide, estimated.`,
          url: abs(`/live/chain/${c.toLowerCase()}/`),
          dateModified: updated || SITE.asOf,
          creator: { '@type': 'Organization', name: SITE.name, url: SITE.url },
          license: 'https://opensource.org/licenses/MIT',
          isAccessibleForFree: true,
        }}
      />
      <Breadcrumbs items={[{ href: '/', label: 'Home' }, { href: '/live/', label: 'Live' }, { label: c }]} />
      <PageHeader
        eyebrow="Live · chain"
        title={`DeFi liquidations on ${c}`}
        lead="Completed liquidations only, market-wide, estimated at collection-time prices."
        asOf={
          <AsOf>
            <LiveAsOf updatedAt={updated} />
          </AsOf>
        }
      />
      {active.length > 0 && (
        <section className="space-y-6">
          <TotalsGrid sources={active} />
          <DailyCharts sources={active} />
        </section>
      )}
      <section className="mt-10">
        <h2 className="mb-3 text-xl font-semibold">Sources on {c}</h2>
        <SourcesTable sources={sources} />
      </section>
      {boardRows.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-xl font-semibold">
            Research board rows on {c} ({boardRows.length})
          </h2>
          <ul className="grid gap-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {boardRows.map((r) => (
              <li key={r.id}>
                <Link href={`/protocols/${r.slug}/`}>{r.name}</Link> <span className="text-muted">· {r.statusLabel}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Container>
  );
}
