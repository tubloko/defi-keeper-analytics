import { Container, PageHeader } from '@/components/ui';
import { pageMeta } from '@/lib/site';
import { ContactForm } from '@/components/ContactForm';

export const metadata = pageMeta({
  title: 'Contact',
  description: 'Send a message to Krok Labs about DeFi liquidation analytics, the data on this site, or anything else.',
  path: '/contact/',
});

export default function ContactPage() {
  return (
    <Container className="max-w-2xl">
      <PageHeader title="Contact" lead="Write whatever you want: questions, corrections, data requests or anything else." asOf={<span />} />
      <ContactForm idPrefix="contact" />
    </Container>
  );
}
