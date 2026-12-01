import Link from 'next/link';
import { Container, PageHeader } from '@/components/ui';
import { getReports } from '@/lib/data';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta({
  title: 'DeFi Liquidation Market Reports',
  description:
    'Research reports on DeFi liquidation markets: who wins liquidations, liquidator speed on Solana and Sui, keyed vs keyless access, L2 and Monad markets.',
  path: '/reports/',
});

export default function ReportsPage() {
  const reports = getReports();
  return (
    <Container>
      <PageHeader
        eyebrow="Reports"
        title="Research reports"
        lead="Market-wide measurements of liquidation and keeper markets. Every money figure is what all participants together earned, never anyone's income."
      />
      <ul className="grid gap-5 md:grid-cols-2">
        {reports.map((r) => (
          <li key={r.slug} className="rounded-xl border border-line bg-card p-6">
            <p className="text-xs text-muted">
              {r.date} · {Math.max(1, Math.round(r.words / 230))} min read
            </p>
            <h2 className="mt-1 text-lg font-semibold leading-snug">
              <Link href={`/reports/${r.slug}/`} className="text-fg">
                {r.title}
              </Link>
            </h2>
            <p className="mt-2 text-sm text-muted">{r.description}</p>
            {r.keyFindings[0] && <p className="mt-3 border-l-2 border-accent pl-3 text-sm">{r.keyFindings[0]}</p>}
          </li>
        ))}
      </ul>
    </Container>
  );
}
