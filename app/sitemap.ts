import type { MetadataRoute } from 'next';
import { BOARD, getLiveSources, getReports, liveChains, liveUpdatedAt } from '@/lib/data';
import { SITE, abs } from '@/lib/site';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const asOf = new Date(SITE.asOf);
  const live = getLiveSources();
  const liveTs = liveUpdatedAt(live);
  const liveDate = liveTs ? new Date(liveTs) : asOf;
  return [
    { url: abs('/'), lastModified: liveDate, changeFrequency: 'daily', priority: 1 },
    { url: abs('/live/'), lastModified: liveDate, changeFrequency: 'hourly', priority: 0.95 },
    ...live.map((s) => ({
      url: abs(`/live/${s.id}/`),
      lastModified: s.updatedAt ? new Date(s.updatedAt) : asOf,
      changeFrequency: 'hourly' as const,
      priority: s.phase === 1 ? 0.9 : 0.4,
    })),
    ...liveChains().map((c) => ({
      url: abs(`/live/chain/${c.toLowerCase()}/`),
      lastModified: liveDate,
      changeFrequency: 'hourly' as const,
      priority: 0.85,
    })),
    { url: abs('/board/'), lastModified: asOf, changeFrequency: 'weekly', priority: 0.8 },
    { url: abs('/reports/'), lastModified: asOf, changeFrequency: 'weekly', priority: 0.8 },
    ...getReports().map((r) => ({ url: abs(`/reports/${r.slug}/`), lastModified: new Date(r.date), changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...BOARD.rows.map((r) => ({ url: abs(`/protocols/${r.slug}/`), lastModified: asOf, changeFrequency: 'monthly' as const, priority: 0.5 })),
    { url: abs('/contact/'), lastModified: asOf, changeFrequency: 'yearly', priority: 0.2 },
  ];
}
