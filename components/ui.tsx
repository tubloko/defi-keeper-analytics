import Link from 'next/link';
import { SITE } from '@/lib/site';

const STATUS_STYLE: Record<string, string> = {
  monitored: 'bg-teal-500/15 text-teal-700 dark:text-teal-300 ring-teal-500/30',
  review: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 ring-sky-500/30',
  monitoring: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 ring-indigo-500/30',
  hold: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 ring-amber-500/30',
  notpursued: 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-300 ring-zinc-500/30',
  inactive: 'bg-zinc-500/10 text-zinc-500 dark:text-zinc-400 ring-zinc-500/20',
  closed: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 ring-rose-500/30',
};

export function StatusBadge({ status, label }: { status: string; label: string }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLE[status] || STATUS_STYLE.review}`}>
      {label}
    </span>
  );
}

export function AsOf({ children }: { children?: React.ReactNode }) {
  return (
    <p className="inline-flex items-center gap-2 rounded-md border border-line bg-card px-2.5 py-1 text-xs text-muted">
      <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
      {children ?? <>Data as of {SITE.asOf}</>}
    </p>
  );
}

export function Container({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-4 sm:px-6 ${className}`}>{children}</div>;
}

export function PageHeader({ eyebrow, title, lead, asOf }: { eyebrow?: string; title: string; lead?: React.ReactNode; asOf?: React.ReactNode }) {
  return (
    <header className="pb-6 pt-10 sm:pt-14">
      {eyebrow && <p className="mb-2 text-sm font-medium uppercase tracking-wider text-accent">{eyebrow}</p>}
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      {lead && <div className="mt-3 max-w-3xl text-lg text-muted">{lead}</div>}
      <div className="mt-4">{asOf ?? <AsOf />}</div>
    </header>
  );
}

export function Breadcrumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="pt-6 text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden>/</span>}
            {it.href ? <Link href={it.href}>{it.label}</Link> : <span aria-current="page">{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-xl border border-line bg-card p-4">
      <div className="text-xs uppercase tracking-wider text-muted">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
    </div>
  );
}

export function BarChart({ data, label, valueKey = 'bonusUsd', format }: { data: { date: string; [k: string]: number | string }[]; label: string; valueKey?: string; format?: (v: number) => string }) {
  const w = 720;
  const h = 180;
  const pad = 24;
  const vals = data.map((d) => Number(d[valueKey]) || 0);
  const max = Math.max(1, ...vals);
  const bw = (w - pad * 2) / Math.max(1, data.length);
  const total = vals.reduce((a, b) => a + b, 0);
  return (
    <figure className="rounded-xl border border-line bg-card p-4">
      <figcaption className="mb-2 text-sm text-muted">{label}</figcaption>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full" role="img" aria-label={`${label}. Total ${format ? format(total) : total}.`}>
        <line x1={pad} y1={h - pad} x2={w - pad} y2={h - pad} stroke="var(--line)" />
        {data.map((d, i) => {
          const v = vals[i];
          const bh = ((h - pad * 2) * Math.max(0, v)) / max;
          return (
            <rect key={d.date} x={pad + i * bw + 1} y={h - pad - bh} width={Math.max(1, bw - 2)} height={bh} rx={2} fill="var(--accent)" opacity={0.85}>
              <title>{`${d.date}: ${format ? format(v) : v}`}</title>
            </rect>
          );
        })}
        <text x={pad} y={h - 6} fontSize="11" fill="var(--muted)">{data[0]?.date}</text>
        <text x={w - pad} y={h - 6} fontSize="11" fill="var(--muted)" textAnchor="end">{data[data.length - 1]?.date}</text>
        <text x={pad} y={14} fontSize="11" fill="var(--muted)">max {format ? format(max) : max}</text>
      </svg>
    </figure>
  );
}
