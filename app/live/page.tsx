import Link from 'next/link';
import { AsOf, Container, PageHeader } from '@/components/ui';
import { DailyCharts, LiveAsOf, SourcesTable, TotalsGrid } from '@/components/LiveViews';
import { getLiveSources, liveChains, liveUpdatedAt } from '@/lib/data';
import { JsonLd } from '@/lib/jsonld';
import { SITE, abs, pageMeta } from '@/lib/site';

const description =
  'Live, hourly-updated DeFi liquidations: Aave V3 on Ethereum, Arbitrum, Base, Optimism and Polygon, and Kamino, marginfi and Jupiter Lend on Solana. Market-wide totals and top liquidators.';
export const metadata = pageMeta({ title: 'Live DeFi Liquidations Tracker (Aave V3, Kamino, marginfi)', description, path: '/live/' });

export default function LivePage() {
  const all = getLiveSources();
  const active = all.filter((s) => s.phase === 1);
  const updated = liveUpdatedAt(all);
  return (
    <Container>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Dataset',
          name: 'Live completed DeFi liquidations',
          description,
          url: abs('/live/'),
          dateModified: updated || SITE.asOf,
          creator: { '@type': 'Organization', name: SITE.name, url: SITE.url },
          publisher: { '@type': 'Organization', name: SITE.name, url: SITE.url },
          license: 'https://opensource.org/licenses/MIT',
          isAccessibleForFree: true,
          keywords: ['liquidations', 'Aave V3', 'Kamino', 'marginfi', 'Jupiter Lend', 'DeFi'],
          variableMeasured: ['liquidation count', 'debt repaid (USD, estimated)', 'liquidator bonus (USD, estimated)'],
        }}
      />
      <PageHeader
        eyebrow="Live"
        title="Live DeFi liquidations"
        lead={
          <>
            Completed liquidations read directly from public chains every hour. Values are <strong>market-wide, estimated</strong> at
            collection-time prices. We only publish completed liquidations — never positions that are close to liquidation.
          </>
        }
        asOf={
          <AsOf>
            <LiveAsOf updatedAt={updated} />
          </AsOf>
        }
      />
      <section aria-label="Totals" className="space-y-6">
        <TotalsGrid sources={active} />
        <DailyCharts sources={active} />
      </section>
      <section className="mt-10">
        <h2 className="mb-3 text-xl font-semibold">Sources</h2>
        <SourcesTable sources={all} />
        <p className="mt-3 text-sm text-muted">
          By chain:{' '}
          {liveChains().map((c, i) => (
            <span key={c}>
              {i > 0 && ' · '}
              <Link href={`/live/chain/${c.toLowerCase()}/`}>{c}</Link>
            </span>
          ))}
        </p>
      </section>
      <section className="prose mt-10 text-sm text-muted">
        <h2>How these numbers are made</h2>
        <ul>
          <li>
            <strong>Aave V3 (EVM)</strong>: every <code>LiquidationCall</code> event of the Aave V3 Pool. Debt repaid = debt amount × price;
            bonus (est.) = seized collateral value − repaid debt value, before gas and any protocol fee share.
          </li>
          <li>
            <strong>Solana (Kamino, marginfi, Jupiter Lend)</strong>: successful program transactions whose logs contain the liquidation
            instruction. &quot;Liquidator net (est.)&quot; is the signer&apos;s token and SOL balance change, after fees. When a program is
            busy, each hourly run reads only its newest transactions, so Solana counts are a lower bound; the source status shows the sampled
            share.
          </li>
          <li>Prices: DefiLlama coins API at collection time. Unpriced tokens show as —.</li>
          <li>
            Liquidator addresses are shown shortened (0x plus 6 hex characters on EVM chains, 6 characters on Solana); counts use a longer
            prefix so distinct liquidators are not merged.
          </li>
          <li>
            Collection started recently, so &quot;7 days&quot; and &quot;30 days&quot; windows show the time actually collected (&quot;since
            &lt;date&gt;&quot;) until they are fully covered.
          </li>
        </ul>
      </section>
    </Container>
  );
}
