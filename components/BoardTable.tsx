'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { StatusBadge } from './ui';

export type BoardRow = {
  id: string;
  slug: string;
  name: string;
  chain: string;
  status: string;
  statusLabel: string;
  statusOrder: number;
  access: string;
  money: string;
  moneySortUsd: number | null;
  note: string;
};

type SortKey = 'id' | 'name' | 'chain' | 'status' | 'money';

export default function BoardTable({ rows, statuses, chains }: { rows: BoardRow[]; statuses: { key: string; label: string }[]; chains: string[] }) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [chain, setChain] = useState('');
  const [minMoney, setMinMoney] = useState(0);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'status', dir: 1 });

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const out = rows.filter(
      (r) =>
        (!status || r.status === status) &&
        (!chain || r.chain === chain) &&
        (!minMoney || (r.moneySortUsd ?? 0) >= minMoney) &&
        (!needle || `${r.id} ${r.name} ${r.chain} ${r.money} ${r.note}`.toLowerCase().includes(needle)),
    );
    const cmp: Record<SortKey, (a: BoardRow, b: BoardRow) => number> = {
      id: (a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }),
      name: (a, b) => a.name.localeCompare(b.name),
      chain: (a, b) => a.chain.localeCompare(b.chain),
      status: (a, b) => a.statusOrder - b.statusOrder || (b.moneySortUsd ?? -1) - (a.moneySortUsd ?? -1),
      money: (a, b) => (a.moneySortUsd ?? -1) - (b.moneySortUsd ?? -1),
    };
    return out.sort((a, b) => cmp[sort.key](a, b) * sort.dir);
  }, [rows, q, status, chain, minMoney, sort]);

  const th = (key: SortKey, label: string, cls = '') => (
    <th scope="col" className={cls} aria-sort={sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button
        type="button"
        className="inline-flex items-center gap-1 uppercase hover:text-fg"
        onClick={() => setSort((s) => ({ key, dir: s.key === key ? ((-s.dir) as 1 | -1) : key === 'money' ? -1 : 1 }))}
      >
        {label}
        <span aria-hidden>{sort.key === key ? (sort.dir === 1 ? '▲' : '▼') : '↕'}</span>
      </button>
    </th>
  );

  const input = 'rounded-lg border border-line bg-card px-3 py-2 text-sm text-fg';
  return (
    <div>
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex flex-col gap-1 text-xs text-muted">
          Search
          <input className={input} type="search" placeholder="Protocol, chain, note…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Status
          <select className={input} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {statuses.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Chain
          <select className={input} value={chain} onChange={(e) => setChain(e.target.value)}>
            <option value="">All chains</option>
            {chains.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Headline figure at least
          <select className={input} value={minMoney} onChange={(e) => setMinMoney(Number(e.target.value))}>
            <option value={0}>Any amount</option>
            <option value={100}>$100</option>
            <option value={1000}>$1k</option>
            <option value={10000}>$10k</option>
            <option value={100000}>$100k</option>
          </select>
        </label>
      </div>
      <p className="mb-2 text-sm text-muted" aria-live="polite">
        Showing {filtered.length} of {rows.length} rows
      </p>
      <div className="max-h-[75vh] overflow-auto rounded-xl border border-line bg-card">
        <table className="data-table">
          <thead>
            <tr>
              {th('id', 'ID')}
              {th('name', 'Protocol / action')}
              {th('chain', 'Chain')}
              {th('status', 'Status')}
              {th('money', 'Market-wide money')}
              <th scope="col" className="hidden lg:table-cell">
                Notes
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap font-mono text-xs text-muted">{r.id}</td>
                <td className="min-w-[12rem]">
                  <Link href={`/protocols/${r.slug}/`} className="font-medium">
                    {r.name}
                  </Link>
                </td>
                <td className="whitespace-nowrap">{r.chain}</td>
                <td>
                  <StatusBadge status={r.status} label={r.statusLabel} />
                </td>
                <td className="min-w-[14rem] text-sm">{r.money}</td>
                <td className="hidden min-w-[16rem] text-sm text-muted lg:table-cell">{r.note || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
