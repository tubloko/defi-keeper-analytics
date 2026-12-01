import { SITE } from '@/lib/site';

export function ContactForm({ idPrefix = 'c' }: { idPrefix?: string }) {
  const field = 'mt-1 w-full rounded-lg border border-line bg-card px-3 py-2 text-fg';
  return (
    <form action={SITE.formspree} method="POST" className="space-y-5">
      <div>
        <label htmlFor={`${idPrefix}-name`} className="text-sm font-medium">
          Name <span className="font-normal text-muted">(optional)</span>
        </label>
        <input id={`${idPrefix}-name`} name="name" type="text" autoComplete="name" className={field} />
      </div>
      <div>
        <label htmlFor={`${idPrefix}-contact`} className="text-sm font-medium">
          Email or other contact <span className="font-normal text-muted">(optional)</span>
        </label>
        <input id={`${idPrefix}-contact`} name="_replyto" type="text" autoComplete="email" className={field} />
      </div>
      <div>
        <label htmlFor={`${idPrefix}-message`} className="text-sm font-medium">
          Message
        </label>
        <textarea id={`${idPrefix}-message`} name="message" required rows={6} className={field} />
      </div>
      <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <button type="submit" className="rounded-lg bg-accent px-5 py-2 font-medium text-bg hover:opacity-90">
        Send
      </button>
      <p className="text-sm text-muted">After sending you&apos;ll be taken to a confirmation page.</p>
    </form>
  );
}
