import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Breadcrumbs, Container, PageHeader, StatusBadge } from '@/components/ui';
import { BOARD, STATUS_ORDER } from '@/lib/data';
import { JsonLd } from '@/lib/jsonld';
import { SITE, abs, pageMeta } from '@/lib/site';

export const dynamicParams = false;
export function generateStaticParams() {
  return BOARD.rows.map((r) => ({ slug: r.slug }));
}

const find = (slug: string) => BOARD.rows.find((r) => r.slug === slug);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const r = find((await params).slug);
  if (!r) return {};
  // Avoid repeating the chain when the name already contains it; keep titles short.
  const hasChain = r.name.toLowerCase().includes(r.chain.toLowerCase());
  const title = hasChain ? `${r.name}: liquidation market` : `${r.name} on ${r.chain}: liquidation market`;
  const description = `${r.name} on ${r.chain}: ${r.statusLabel.toLowerCase()}. Market-wide money: ${r.money}`.slice(0, 155);
  return pageMeta({ title, description, path: `/protocols/${r.slug}/` });
}

export default async function ProtocolPage({ params }: { params: Promise<{ slug: string }> }) {
  const r = find((await params).slug);
  if (!r) notFound();
  const blurb = STATUS_ORDER.find((s) => s.key === r.status)?.blurb;
  const related = BOARD.rows.filter((x) => x.chain === r.chain && x.id !== r.id).slice(0, 8);
  return (
    <Container>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Board', item: abs('/board/') },
            { '@type': 'ListItem', position: 2, name: `${r.name} (${r.chain})`, item: abs(`/protocols/${r.slug}/`) },
          ],
        }}
      />
      <Breadcrumbs items={[{ href: '/', label: 'Home' }, { href: '/board/', label: 'Board' }, { label: r.id }]} />
      <PageHeader eyebrow={`${r.id} · ${r.chain}`} title={r.name} />
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-xl border border-line bg-card p-5">
            <h2 className="text-sm font-medium uppercase tracking-wider text-muted">Market-wide money</h2>
            <p className="mt-2 text-lg">{r.money}</p>
            <p className="mt-2 text-xs text-muted">
              What all liquidators or keepers together earned; not anyone&apos;s income. Abbreviations are explained on the{' '}
              <Link href="/board/">board</Link>.
            </p>
          </section>
          {r.scope && (
            <section>
              <h2 className="text-lg font-semibold">Scope and mechanism</h2>
              <p className="mt-2 text-muted">{r.scope}</p>
            </section>
          )}
          {r.evidence && (
            <section>
              <h2 className="text-lg font-semibold">Evidence summary</h2>
              <p className="mt-2 text-muted">{r.evidence}</p>
            </section>
          )}
          {r.note && (
            <section>
              <h2 className="text-lg font-semibold">Open questions</h2>
              <p className="mt-2 text-muted">{r.note}</p>
            </section>
          )}
        </div>
        <aside className="space-y-4">
          <dl className="rounded-xl border border-line bg-card p-5 text-sm">
            <dt className="text-muted">Status</dt>
            <dd className="mb-3 mt-1">
              <StatusBadge status={r.status} label={r.statusLabel} />
              {blurb && <p className="mt-1 text-xs text-muted">{blurb}</p>}
            </dd>
            <dt className="text-muted">Chain</dt>
            <dd className="mb-3 mt-1">{r.chain}</dd>
            <dt className="text-muted">Who may liquidate</dt>
            <dd className="mt-1">{r.access}</dd>
          </dl>
          {related.length > 0 && (
            <nav aria-label={`Other rows on ${r.chain}`} className="rounded-xl border border-line bg-card p-5 text-sm">
              <h2 className="mb-2 font-medium">Also on {r.chain}</h2>
              <ul className="space-y-1">
                {related.map((x) => (
                  <li key={x.id}>
                    <Link href={`/protocols/${x.slug}/`}>{x.name}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </aside>
      </div>
      <p className="mt-10 text-sm text-muted">
        Source: {SITE.name} research, data as of {SITE.asOf}. See the <Link href="/reports/methodology/">methodology</Link>.
      </p>
    </Container>
  );
}
