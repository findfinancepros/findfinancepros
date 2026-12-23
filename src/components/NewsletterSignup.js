import Link from 'next/link';
import { newsletterConfig } from '@/lib/newsletter/config';

/**
 * Sign-up box for the newsletter, hosted by beehiiv. Shows nothing until
 * NEWSLETTER_BEEHIIV_EMBED_ID is set (see src/lib/newsletter/config.js).
 * The form itself is beehiiv's, so the email address goes straight to
 * beehiiv and is never stored in our database.
 */
export default function NewsletterSignup() {
  const cfg = newsletterConfig();
  if (!cfg) return null;

  return (
    <section aria-labelledby="newsletter-heading" className="border-b border-white/10 pb-10 mb-10">
      <div className="grid md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-6">
          <h3 id="newsletter-heading" className="font-display text-xl text-white mb-2">
            {cfg.name}
          </h3>
          <p className="text-sm leading-relaxed">
            A free weekly email for owners and partners of accounting, tax and advisory firms in the US and Canada:
            who is buying firms, how firms are using AI, and the numbers worth knowing.
          </p>
        </div>
        <div className="md:col-span-6">
          <iframe
            src={cfg.embedUrl}
            title={`Subscribe to ${cfg.name}`}
            className="w-full rounded-md"
            style={{ height: 52, border: 0, background: 'transparent' }}
            loading="lazy"
            data-test-id="beehiiv-embed"
          />
          <p className="text-xs text-white/50 mt-2 leading-relaxed">
            By subscribing you agree to receive {cfg.name} by email from FPnA People Inc., Suite 1400, 18 King St E,
            Toronto, ON M5C 1C4. You can unsubscribe at any time from any issue. See our{' '}
            <Link href="/privacy" className="underline hover:text-warm-300">Privacy Policy</Link>.
          </p>
        </div>
      </div>
    </section>
  );
}
