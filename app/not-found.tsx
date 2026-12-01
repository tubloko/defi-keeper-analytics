import Link from 'next/link';
import { Container } from '@/components/ui';

export const metadata = { title: 'Page not found', robots: { index: false } };

export default function NotFound() {
  return (
    <Container className="py-24">
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <p className="mt-3 text-muted">
        Try the <Link href="/board/">board</Link>, <Link href="/live/">live data</Link> or <Link href="/reports/">reports</Link>.
      </p>
    </Container>
  );
}
