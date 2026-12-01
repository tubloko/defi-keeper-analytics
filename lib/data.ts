import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { marked } from 'marked';
import board from '@/data/board.json';

export type Row = (typeof board.rows)[number];
export const BOARD = board;
export const STATUS_ORDER: { key: string; label: string; blurb: string }[] = [
  { key: 'monitored', label: 'Monitored', blurb: 'Measured in depth; market-wide activity is tracked on an ongoing basis. Only market-wide gross figures are shown.' },
  { key: 'review', label: 'Under review', blurb: 'Measurement or screening is still open.' },
  { key: 'monitoring', label: 'Watch list', blurb: 'Small or contested today; re-measured when something changes.' },
  { key: 'hold', label: 'On hold', blurb: 'Postponed until a date or an external event.' },
  { key: 'notpursued', label: 'Not pursued', blurb: 'Measured and not pursued for this exact row.' },
  { key: 'inactive', label: 'Inactive', blurb: 'Mechanism gone or no money flowing.' },
  { key: 'closed', label: 'Closed to outside liquidators', blurb: 'Only allow-listed or protocol-run liquidators can act.' },
];

const ROOT = process.cwd();

// ---------- reports ----------
export type Report = {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  keyFindings: string[];
  html: string;
  words: number;
};
const ORDER = [
  'who-wins-defi-liquidations',
  'no-free-lane-new-protocols',
  'l2-ethereum-monad-round',
  'solana-liquidator-speed',
  'sui-liquidator-speed',
  'keyed-vs-keyless-solana',
  'keyed-vs-keyless-sui',
  'methodology',
];
let reportsCache: Report[] | null = null;
export function getReports(): Report[] {
  if (reportsCache) return reportsCache;
  const dir = path.join(ROOT, 'content', 'reports');
  reportsCache = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const { data, content } = matter(fs.readFileSync(path.join(dir, f), 'utf8'));
      return {
        slug: f.replace(/\.md$/, ''),
        title: String(data.title),
        description: String(data.description),
        date: String(data.date),
        tags: (data.tags as string[]) || [],
        keyFindings: (data.keyFindings as string[]) || [],
        html: marked.parse(content, { async: false, gfm: true }) as string,
        words: content.split(/\s+/).length,
      };
    })
    .sort((a, b) => ORDER.indexOf(a.slug) - ORDER.indexOf(b.slug));
  return reportsCache;
}
export const getReport = (slug: string) => getReports().find((r) => r.slug === slug);

// ---------- live ----------
export type LiveEvent = {
  ts: number;
  tx: string;
  collateral: string;
  debt: string;
  repaidUsd: number | null;
  bonusUsd: number | null;
  liquidator: string;
};
export type Totals = {
  count: number;
  repaidUsd: number;
  bonusUsd: number;
  uniqueLiquidators: number;
  top: { liquidator: string; count: number; share: number }[];
};
export type LiveSource = {
  id: string;
  protocol: string;
  chain: string;
  explorer: string | null;
  phase: number;
  status: { state: string; note?: string | null };
  updatedAt: string | null;
  coverageFrom?: string | null;
  sampled?: boolean;
  summary: { d1: Totals; d7: Totals; d30: Totals };
  daily: Record<string, { count: number; repaidUsd: number; bonusUsd: number }>;
  recent: LiveEvent[];
};
let liveCache: LiveSource[] | null = null;
export function getLiveSources(): LiveSource[] {
  if (liveCache) return liveCache;
  const dir = path.join(ROOT, 'data', 'live');
  if (!fs.existsSync(path.join(dir, 'index.json'))) return (liveCache = []);
  const idx = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')) as { sources: { id: string }[] };
  liveCache = idx.sources
    .filter((s) => fs.existsSync(path.join(dir, `${s.id}.json`)))
    .map((s) => JSON.parse(fs.readFileSync(path.join(dir, `${s.id}.json`), 'utf8')) as LiveSource);
  return liveCache;
}
export function liveUpdatedAt(sources = getLiveSources()): string | null {
  return sources.map((s) => s.updatedAt).filter((x): x is string => !!x).sort().pop() || null;
}
export const liveChains = () => [...new Set(getLiveSources().map((s) => s.chain))];

// Covered time window: collection started at `coverageFrom`. A "last N days" figure is only
// labelled as such once N days are actually covered; before that it says "since <date>".
export function coveredDays(sources: LiveSource[]): number | null {
  const starts = sources.map((s) => s.coverageFrom).filter((x): x is string => !!x).sort();
  const end = liveUpdatedAt(sources);
  if (!starts.length || !end) return null;
  return Math.max(0, (Date.parse(end) - Date.parse(starts[0])) / 86400000);
}
export function coverageStart(sources: LiveSource[]): string | null {
  return sources.map((s) => s.coverageFrom).filter((x): x is string => !!x).sort()[0] || null;
}
export function windowLabel(days: number, sources: LiveSource[]): string {
  const cov = coveredDays(sources);
  const from = coverageStart(sources);
  const base = days === 1 ? 'Last 24 h' : `Last ${days} days`;
  if (cov == null || !from || cov >= days - 0.05) return base;
  const span = cov < 2 ? `${Math.max(1, Math.round(cov * 24))} h` : `${Math.floor(cov)} days`;
  return `Since ${from.slice(0, 10)} (${span} collected)`;
}
export const hasSampled = (sources: LiveSource[]) => sources.some((s) => s.sampled || s.chain === 'Solana');

export function sumTotals(list: Totals[]) {
  return list.reduce(
    (a, t) => ({ count: a.count + t.count, repaidUsd: a.repaidUsd + t.repaidUsd, bonusUsd: a.bonusUsd + t.bonusUsd }),
    { count: 0, repaidUsd: 0, bonusUsd: 0 },
  );
}

export function mergedDaily(sources: LiveSource[], days = 30) {
  const out: Record<string, { count: number; bonusUsd: number; repaidUsd: number }> = {};
  const now = Date.now();
  for (let i = days - 1; i >= 0; i--) out[new Date(now - i * 86400000).toISOString().slice(0, 10)] = { count: 0, bonusUsd: 0, repaidUsd: 0 };
  for (const s of sources)
    for (const [d, v] of Object.entries(s.daily || {}))
      if (out[d]) {
        out[d].count += v.count;
        out[d].bonusUsd += v.bonusUsd;
        out[d].repaidUsd += v.repaidUsd;
      }
  return Object.entries(out).map(([date, v]) => ({ date, ...v }));
}
