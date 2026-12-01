import Link from 'next/link';
import type { LiveSource } from '@/lib/data';
import { coverageStart, coveredDays, hasSampled, mergedDaily, sumTotals, windowLabel } from '@/lib/data';
import { fmtTime, fmtUsd } from '@/lib/site';
import { BarChart, Stat } from './ui';

const STATE_LABEL: Record<string, string> = {
  ok: 'Collecting',
  stale: 'Last run failed — showing last good data',
  error: 'Collector error',
  pending: 'Waiting for first run',
  'not-configured': 'Not collected yet',
  planned: 'Coming soon (phase 2)',
};

export function SourceStatus({ s }: { s: LiveSource }) {
  return (
    <span className="text-xs text-muted">
      {STATE_LABEL[s.status.state] || s.status.state}
      {s.status.note && s.status.state !== 'planned' ? ` · ${s.status.note}` : ''}
    </span>
  );
}

export function SourcesTable({ sources }: { sources: LiveSource[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-card">
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">Protocol</th>
            <th scope="col">Chain</th>
            <th scope="col" className="num">24 h</th>
            <th scope="col" className="num">7 d*</th>
            <th scope="col" className="num">30 d*</th>
            <th scope="col" className="num">Bonus 30 d* (est.)</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {sources.map((s) => (
            <tr key={s.id}>
              <td>
                <Link href={`/live/${s.id}/`} className="font-medium">
                  {s.protocol}
                </Link>
              </td>
              <td>
                <Link href={`/live/chain/${s.chain.toLowerCase()}/`} className="text-fg">
                  {s.chain}
                </Link>
              </td>
              <td className="num">{s.phase === 1 ? lb(s, s.summary.d1.count) : '—'}</td>
              <td className="num">{s.phase === 1 ? lb(s, s.summary.d7.count) : '—'}</td>
              <td className="num">{s.phase === 1 ? lb(s, s.summary.d30.count) : '—'}</td>
              <td className="num">{s.phase === 1 ? fmtUsd(s.summary.d30.bonusUsd) : '—'}</td>
              <td>
                <SourceStatus s={s} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="px-4 py-2 text-xs text-muted">
        * Windows cover only the time collected so far
        {coverageStart(sources.filter((s) => s.phase === 1)) ? ` (since ${coverageStart(sources.filter((s) => s.phase === 1))!.slice(0, 10)})` : ''}. ≥ marks a
        sampled lower bound (Solana: only part of each hour&apos;s program transactions is read).
      </p>
    </div>
  );
}

// Solana counts are sampled: show them as a lower bound.
const lb = (s: LiveSource, n: number) => (s.chain === 'Solana' || s.sampled ? `≥${n}` : n);

export function TotalsGrid({ sources }: { sources: LiveSource[] }) {
  const rows = [
    [windowLabel(1, sources), sumTotals(sources.map((s) => s.summary.d1))],
    [windowLabel(7, sources), sumTotals(sources.map((s) => s.summary.d7))],
    [windowLabel(30, sources), sumTotals(sources.map((s) => s.summary.d30))],
  ] as const;
  const sampled = hasSampled(sources);
  return (
    <div>
    <div className="grid gap-4 md:grid-cols-3">
      {rows.map(([label, t]) => (
        <div key={label} className="rounded-xl border border-line bg-card p-4">
          <div className="text-xs uppercase tracking-wider text-muted">{label}</div>
          <div className="mt-2 grid grid-cols-3 gap-2 text-sm">
            <div>
              <div className="text-xl font-semibold tabular-nums">{t.count.toLocaleString('en-US')}</div>
              <div className="text-xs text-muted">liquidations</div>
            </div>
            <div>
              <div className="text-xl font-semibold tabular-nums">{fmtUsd(t.repaidUsd)}</div>
              <div className="text-xs text-muted">debt repaid</div>
            </div>
            <div>
              <div className="text-xl font-semibold tabular-nums">{fmtUsd(t.bonusUsd)}</div>
              <div className="text-xs text-muted">bonus (est.)</div>
            </div>
          </div>
        </div>
      ))}
    </div>
      {sampled && (
        <p className="mt-2 text-xs text-muted">
          Totals include Solana sources, which are sampled: their counts and values are lower bounds.
        </p>
      )}
    </div>
  );
}

export function DailyCharts({ sources }: { sources: LiveSource[] }) {
  const cov = coveredDays(sources);
  const days = cov == null ? 30 : Math.min(30, Math.max(1, Math.ceil(cov) + 1));
  const daily = mergedDaily(sources, days);
  const span = days >= 30 ? 'last 30 days' : `since ${coverageStart(sources)?.slice(0, 10)}`;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <BarChart data={daily} valueKey="count" label={`Completed liquidations per day, ${span} (market-wide)`} />
      <BarChart data={daily} valueKey="bonusUsd" format={(v) => fmtUsd(v)} label={`Estimated liquidator bonus per day, USD, ${span} (market-wide)`} />
    </div>
  );
}

export function TopLiquidators({ s }: { s: LiveSource }) {
  const top = s.summary.d30.top;
  const win = windowLabel(30, [s]).toLowerCase();
  if (!top.length) return <p className="text-sm text-muted">No liquidations recorded ({win}).</p>;
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-card">
      <table className="data-table">
        <caption className="sr-only">Top liquidators by count, {win}</caption>
        <thead>
          <tr>
            <th scope="col">Liquidator (shortened)</th>
            <th scope="col" className="num">Liquidations</th>
            <th scope="col" className="num">Share of count</th>
          </tr>
        </thead>
        <tbody>
          {top.map((t) => (
            <tr key={t.liquidator}>
              <td className="font-mono text-xs">{t.liquidator}…</td>
              <td className="num">{t.count}</td>
              <td className="num">{Math.round(t.share * 100)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="px-4 py-2 text-xs text-muted">
        {s.summary.d30.uniqueLiquidators} distinct liquidators ({win}).{s.chain === 'Solana' ? ' Sampled: lower bound.' : ''}
      </p>
    </div>
  );
}

export function RecentTable({ s }: { s: LiveSource }) {
  if (!s.recent.length) return <p className="text-sm text-muted">No completed liquidations recorded yet.</p>;
  const solana = s.chain === 'Solana';
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-card">
      <table className="data-table">
        <caption className="sr-only">Recent completed liquidations on {s.protocol} ({s.chain})</caption>
        <thead>
          <tr>
            <th scope="col">Time (UTC)</th>
            <th scope="col">{solana ? 'Tokens' : 'Collateral / debt'}</th>
            {!solana && <th scope="col" className="num">Repaid (USD)</th>}
            <th scope="col" className="num">{solana ? 'Liquidator net (est.)' : 'Bonus (est.)'}</th>
            <th scope="col">Liquidator</th>
            <th scope="col">Tx</th>
          </tr>
        </thead>
        <tbody>
          {s.recent.slice(0, 50).map((e, i) => (
            <tr key={i}>
              <td className="whitespace-nowrap tabular-nums">{new Date(e.ts * 1000).toISOString().replace('T', ' ').slice(0, 16)}</td>
              <td className="whitespace-nowrap">{solana ? e.collateral : `${e.collateral} / ${e.debt}`}</td>
              {!solana && <td className="num">{fmtUsd(e.repaidUsd)}</td>}
              <td className="num">{fmtUsd(e.bonusUsd)}</td>
              <td className="font-mono text-xs">{e.liquidator}…</td>
              <td>
                {s.explorer && (
                  <a href={`${s.explorer}/tx/${e.tx}`} rel="nofollow noopener" className="text-xs">
                    view
                  </a>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function LiveAsOf({ updatedAt }: { updatedAt: string | null }) {
  return <>Data as of {fmtTime(updatedAt)} · market-wide, estimated</>;
}

export { Stat };
