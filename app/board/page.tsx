import Link from 'next/link';
import BoardTable from '@/components/BoardTable';
import { Container, PageHeader } from '@/components/ui';
import { BOARD, STATUS_ORDER } from '@/lib/data';
import { JsonLd } from '@/lib/jsonld';
import { SITE, abs, pageMeta } from '@/lib/site';

const title = `DeFi Liquidation & Keeper Protocol Board (${BOARD.total} rows)`;
const description = `Filterable board of ${BOARD.total} DeFi liquidation and keeper opportunities by protocol, chain and status, with market-wide money per month. Data as of ${SITE.asOf}.`;
export const metadata = pageMeta({ title, description, path: '/board/' });

export default function BoardPage() {
  const rows = BOARD.rows.map(({ id, slug, name, chain, status, statusLabel, statusOrder, access, money, moneySortUsd, note }) => ({
    id, slug, name, chain, status, statusLabel, statusOrder, access, money, moneySortUsd, note,
  }));
  const statuses = STATUS_ORDER.filter((s) => (BOARD.counts as Record<string, number>)[s.key]);
  return (
    <Container>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Dataset',
          name: 'DeFi liquidation and keeper protocol board',
          description,
          url: abs('/board/'),
          creator: { '@type': 'Organization', name: SITE.name, url: SITE.url },
          publisher: { '@type': 'Organization', name: SITE.name, url: SITE.url },
          license: 'https://opensource.org/licenses/MIT',
          dateModified: SITE.asOf,
          temporalCoverage: '2026-05-01/2026-12-01',
          keywords: ['DeFi', 'liquidations', 'keepers', 'MEV', 'lending protocols'],
          variableMeasured: ['market-wide gross liquidation payouts per month', 'market-wide residual (historical estimate)', 'status'],
          isAccessibleForFree: true,
        }}
      />
      <PageHeader
        eyebrow="Protocol board"
        title="DeFi liquidation and keeper board"
        lead={
          <>
            {BOARD.total} protocol × chain × action rows we have screened. The money column is <strong>market-wide</strong>: what all callers
            together earned per month, not anyone&apos;s income. Click a row for its scope and evidence summary. How we measure:{' '}
            <Link href="/reports/methodology/">methodology</Link>.
          </>
        }
      />
      <section aria-label="Status counts" className="mb-6 flex flex-wrap gap-2 text-sm">
        {statuses.map((s) => (
          <span key={s.key} className="rounded-lg border border-line bg-card px-3 py-1.5" title={s.blurb}>
            {s.label}: <strong className="tabular-nums">{(BOARD.counts as Record<string, number>)[s.key]}</strong>
          </span>
        ))}
      </section>
      <BoardTable rows={rows} statuses={statuses} chains={BOARD.chains} />
      <section className="prose mt-10 text-sm text-muted">
        <h2>Reading the money column</h2>
        <p>
          Abbreviations: <strong>G</strong> gross (bonus or reward paid to all liquidators/keepers), <strong>R</strong> market-wide
          residual, i.e. gross paid to all liquidators minus their estimated costs (gas, tips, bids, swap exit), a historical estimate and
          not a forecast for any participant, <strong>N</strong> all winners&apos; combined realised net, <strong>med</strong> median
          (complete or calm) month, <strong>mean</strong> average month including stress days, <strong>mark</strong> valued at the
          protocol&apos;s oracle price, <strong>exit</strong> valued after selling the seized collateral. Periods are May–November 2026 unless
          stated. The sortable &quot;headline figure&quot; is the first dollar amount in the cell and is only a rough ordering aid.
        </p>
        <h2>Status labels</h2>
        <ul>
          {STATUS_ORDER.map((s) => (
            <li key={s.key}>
              <strong>{s.label}</strong>: {s.blurb}
            </li>
          ))}
        </ul>
        <p>A status applies to one exact protocol, chain and action, never to a whole protocol family.</p>
      </section>
    </Container>
  );
}
