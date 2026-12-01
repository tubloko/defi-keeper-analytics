import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AsOf, Breadcrumbs, Container, PageHeader, Stat } from '@/components/ui';
import { DailyCharts, LiveAsOf, RecentTable, SourceStatus, TopLiquidators } from '@/components/LiveViews';
import { getLiveSources, windowLabel } from '@/lib/data';
import { JsonLd } from '@/lib/jsonld';
import { SITE, abs, fmtUsd, pageMeta } from '@/lib/site';

export const dynamicParams = false;
export function generateStaticParams() {
  return getLiveSources().map((s) => ({ source: s.id }));
}
const find = (id: string) => getLiveSources().find((s) => s.id === id);

export async function generateMetadata({ params }: { params: Promise<{ source: string }> }) {
  const s = find((await params).source);
  if (!s) return {};
  const title = `${s.protocol} Liquidations on ${s.chain} — Live Tracker`;
  const description =
    s.phase === 1
      ? `Live ${s.protocol} liquidations on ${s.chain}: recent liquidations, daily, weekly and monthly totals, top liquidators. Market-wide, estimated, updated hourly.`
      : `${s.protocol} liquidations on ${s.chain}: live tracking coming soon. Board research and reports available now.`;
  return pageMeta({ title, description, path: `/live/${s.id}/` });
}

export default async function SourcePage({ params }: { params: Promise<{ source: string }> }) {
  const s = find((await params).source);
  if (!s) notFound();
  const others = getLiveSources().filter((x) => x.id !== s.id && x.phase === 1);
  const solana = s.chain === 'Solana';
  const lb = solana ? '≥' : '';
  return (
    <Container>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Dataset',
          name: `${s.protocol} liquidations on ${s.chain}`,
          description: `Completed ${s.protocol} liquidations on ${s.chain}, market-wide, estimated.`,
          url: abs(`/live/${s.id}/`),
          dateModified: s.updatedAt || SITE.asOf,
          creator: { '@type': 'Organization', name: SITE.name, url: SITE.url },
          license: 'https://opensource.org/licenses/MIT',
          isAccessibleForFree: true,
        }}
      />
      <Breadcrumbs items={[{ href: '/', label: 'Home' }, { href: '/live/', label: 'Live' }, { label: `${s.protocol} · ${s.chain}` }]} />
      <PageHeader
        eyebrow={`Live · ${s.chain}`}
        title={`${s.protocol} liquidations on ${s.chain}`}
        lead={<SourceStatus s={s} />}
        asOf={
          <AsOf>
            <LiveAsOf updatedAt={s.updatedAt} />
          </AsOf>
        }
      />
      {s.phase !== 1 ? (
        <p className="max-w-2xl text-muted">
          Live collection for this source is planned for the next phase. Meanwhile see the <Link href="/board/">protocol board</Link> and the{' '}
          <Link href="/reports/">reports</Link>.
        </p>
      ) : (
        <div className="space-y-10">
          <section className="grid grid-cols-2 gap-4 md:grid-cols-4" aria-label="Totals">
            <Stat label={windowLabel(1, [s])} value={`${lb}${s.summary.d1.count}`} hint={`${fmtUsd(s.summary.d1.bonusUsd)} bonus est.`} />
            <Stat label={windowLabel(7, [s])} value={`${lb}${s.summary.d7.count}`} hint={`${fmtUsd(s.summary.d7.bonusUsd)} bonus est.`} />
            <Stat label={windowLabel(30, [s])} value={`${lb}${s.summary.d30.count}`} hint={`${fmtUsd(s.summary.d30.bonusUsd)} bonus est.`} />
            {solana ? (
              <Stat label="Sampling" value="Lower bound" hint="only part of each hour's program transactions is read" />
            ) : (
              <Stat label={`Debt repaid, ${windowLabel(30, [s]).toLowerCase()}`} value={fmtUsd(s.summary.d30.repaidUsd)} hint="market-wide, estimated" />
            )}
          </section>
          <DailyCharts sources={[s]} />
          <section>
            <h2 className="mb-3 text-xl font-semibold">Top liquidators</h2>
            <TopLiquidators s={s} />
          </section>
          <section>
            <h2 className="mb-3 text-xl font-semibold">Recent liquidations</h2>
            <RecentTable s={s} />
          </section>
        </div>
      )}
      <nav className="mt-12 border-t border-line pt-6 text-sm" aria-label="Other live sources">
        Other sources:{' '}
        {others.map((o, i) => (
          <span key={o.id}>
            {i > 0 && ' · '}
            <Link href={`/live/${o.id}/`}>
              {o.protocol} ({o.chain})
            </Link>
          </span>
        ))}
      </nav>
    </Container>
  );
}
