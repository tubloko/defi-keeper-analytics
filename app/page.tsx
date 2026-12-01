import { ContactForm } from '@/components/ContactForm';
import Link from 'next/link';
import { SITE, fmtUsd, fmtTime, pageMeta } from '@/lib/site';
import { BOARD, getLiveSources, getReports, hasSampled, liveUpdatedAt, sumTotals, windowLabel } from '@/lib/data';
import { AsOf, Container, Stat } from '@/components/ui';
import { JsonLd } from '@/lib/jsonld';

export const metadata = {
  ...pageMeta({ title: SITE.title, description: SITE.description, path: '/' }),
  title: { absolute: SITE.title },
};

const FINDINGS: { text: string; href: string }[] = [
  {
    text: 'Of 25 new or launching lending and perps venues screened in late 2026, none was both paying and uncontested: each was dust, closed to outsiders, or already contested by existing bots.',
    href: '/reports/no-free-lane-new-protocols/',
  },
  {
    text: 'On NAVI, Suilend and Scallop (Sui), all liquidators combined realised about $154.4k net from September to November 2026; the top three operators took 76% of it.',
    href: '/reports/sui-liquidator-speed/',
  },
  {
    text: 'On Sui, 86% of that market-wide net ($132.7k) came from liquidations that needed a freshly pushed, keyed oracle price.',
    href: '/reports/keyed-vs-keyless-sui/',
  },
  {
    text: 'On Jupiter Lend, about 73% of $77.8k in market-wide liquidation rewards went to high-frequency arbitrage firms, for which liquidations are about 1% of their transactions.',
    href: '/reports/who-wins-defi-liquidations/',
  },
  {
    text: 'On Ethereum, incumbent liquidators paid 74–90% of liquidation value to block builders, leaving a calm-month realised median of about $0.5k per month market-wide on the standard-token scope.',
    href: '/reports/l2-ethereum-monad-round/',
  },
];

export default function Home() {
  const reports = getReports();
  const live = getLiveSources().filter((s) => s.phase === 1);
  const t7 = sumTotals(live.map((s) => s.summary.d7));
  const updated = liveUpdatedAt(live);
  // Round down to a conservative multiple of ten (labels such as testnets or L1 variants are not distinct chains).
  const chains = Math.floor(new Set(BOARD.rows.map((r) => r.chain).filter((c) => !/[/+(]|multi|unknown|→|testnet|OEV|L1/i.test(c))).size / 10) * 10;

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: SITE.title,
          url: SITE.url,
          description: SITE.description,
          publisher: { '@type': 'Organization', name: SITE.name, url: SITE.url, sameAs: [SITE.github, SITE.x] },
        }}
      />
      <section className="border-b border-line bg-gradient-to-b from-accent-soft/60 to-transparent">
        <Container className="py-14 sm:py-20">
          <p className="mb-3 text-sm font-medium uppercase tracking-wider text-accent">DeFi liquidation and keeper analytics</p>
          <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Who earns from DeFi liquidations, how much, and how open each market really is.
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-muted">
            We measured {BOARD.total} liquidation and keeper opportunities across {chains}+ chains, and we track completed
            liquidations live. Every dollar figure here is market-wide: what all liquidators together earned, not anyone&apos;s income.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/live/" className="rounded-lg bg-accent px-4 py-2 font-medium text-bg hover:no-underline hover:opacity-90">
              Live liquidations
            </Link>
            <Link href="/board/" className="rounded-lg border border-line bg-card px-4 py-2 font-medium text-fg hover:no-underline hover:border-accent">
              Protocol board
            </Link>
            <Link href="/reports/" className="rounded-lg border border-line bg-card px-4 py-2 font-medium text-fg hover:no-underline hover:border-accent">
              Reports
            </Link>
          </div>
          <div className="mt-6">
            <AsOf />
          </div>
        </Container>
      </section>

      <Container>
        <section className="py-12" aria-labelledby="findings">
          <h2 id="findings" className="text-2xl font-semibold tracking-tight">
            Key findings
          </h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-2">
            {FINDINGS.map((f, i) => (
              <li key={i} className="flex gap-4 rounded-xl border border-line bg-card p-5">
                <span className="text-2xl font-semibold text-accent tabular-nums">{i + 1}</span>
                <div>
                  <p>{f.text}</p>
                  <Link href={f.href} className="mt-2 inline-block text-sm">
                    Read the report →
                  </Link>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="py-6" aria-labelledby="live-now">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="live-now" className="text-2xl font-semibold tracking-tight">
              Live: completed liquidations, {windowLabel(7, live).replace(/^L/, 'l').replace(/^S/, 's')}
            </h2>
            <AsOf>Data as of {fmtTime(updated)}</AsOf>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
            <Stat label="Liquidations" value={t7.count.toLocaleString('en-US')} hint="tracked sources, market-wide" />
            <Stat label="Debt repaid" value={fmtUsd(t7.repaidUsd)} hint="market-wide, estimated" />
            <Stat label="Liquidator bonus" value={fmtUsd(t7.bonusUsd)} hint="market-wide, estimated" />
            <Stat label="Sources tracked" value={live.length} hint="protocol × chain" />
          </div>
          {hasSampled(live) && (
            <p className="mt-3 text-xs text-muted">Solana sources are sampled, so totals are a lower bound.</p>
          )}
          <p className="mt-3 text-sm">
            <Link href="/live/">See all live sources →</Link>
          </p>
        </section>

        <section className="py-12" aria-labelledby="reports">
          <h2 id="reports" className="text-2xl font-semibold tracking-tight">
            Reports
          </h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {reports.map((r) => (
              <li key={r.slug} className="rounded-xl border border-line bg-card p-5">
                <p className="text-xs text-muted">{r.date}</p>
                <h3 className="mt-1 font-semibold leading-snug">
                  <Link href={`/reports/${r.slug}/`} className="text-fg">
                    {r.title}
                  </Link>
                </h3>
                <p className="mt-2 text-sm text-muted">{r.description}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="max-w-2xl py-12" aria-labelledby="contact-home">
          <h2 id="contact-home" className="text-2xl font-semibold tracking-tight">
            Contact
          </h2>
          <p className="mt-2 mb-6 text-muted">Questions, corrections, data requests or anything else.</p>
          <ContactForm idPrefix="home" />
        </section>
        <section className="py-12 text-sm text-muted" aria-label="Links">
          <p>
            Open source (MIT):{' '}
            <a href={SITE.repo} rel="noopener">
              bots
            </a>{' '}
            ·{' '}
            <a href={SITE.siteRepo} rel="noopener">
              this site
            </a>
            . Contact:{' '}
            <a href={SITE.x} rel="me noopener">
              X
            </a>{' '}
            ·{' '}
            <a href={SITE.github} rel="me noopener">
              GitHub
            </a>{' '}
           
          </p>
        </section>
      </Container>
    </>
  );
}
