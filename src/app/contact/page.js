import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { H2, P, A, Email } from '@/components/legal/LegalPage';
import { LEGAL } from '@/lib/legal';
import { pageTitle } from '@/lib/titles';

export const metadata = {
  title: pageTitle('Contact FindFinancePros'),
  description: 'How to reach FindFinancePros to find a firm, fix or remove a listing, or ask about your data.',
  alternates: { canonical: '/contact' },
};

export default function ContactPage() {
  return (
    <>
      <Navbar />

      <section className="hero-gradient text-white py-14 md:py-20">
        <div className="max-w-3xl mx-auto px-6">
          <p className="text-warm-300 font-body text-sm uppercase tracking-wider mb-2">
            <Link href="/" className="hover:text-white transition-colors">Home</Link> / Contact
          </p>
          <h1 className="font-display text-3xl md:text-5xl mb-3">Contact</h1>
          <p className="text-white/80 font-body text-lg">Pick the line that fits, and you&rsquo;ll get a quicker answer.</p>
        </div>
      </section>

      <section className="py-12 md:py-16">
        <div className="max-w-3xl mx-auto px-6">
          <div className="bg-white border border-brand-100 rounded-xl p-6 md:p-10">
            <H2 id="find">You need an accountant, bookkeeper or CFO</H2>
            <P>
              <A href="/get-matched">Tell us what you need</A> and we&rsquo;ll pass your request to up to three firms. To
              reach one firm, open its page and use the details there. We can&rsquo;t give tax advice.
            </P>
            <H2 id="firm">You run a listed firm</H2>
            <P>
              Open your firm&rsquo;s page and choose &ldquo;Claim this listing&rdquo; to edit it yourself. For a fix or a
              removal, see <A href="/corrections">Corrections and Removals</A>. We aim to reply within{' '}
              {LEGAL.correctionResponse}.
            </P>
            <H2 id="add">Your firm isn&rsquo;t listed</H2>
            <P>
              <A href="/submit">Add it for free</A>.
            </P>
            <H2 id="else">Anything else</H2>
            <P>
              Email <Email k="listingsEmail" />. For your personal data, see the{' '}
              <A href="/privacy#requests">Privacy Policy</A>.
            </P>
            <P>
              {LEGAL.legalEntity}, {LEGAL.mailingAddress}
            </P>
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}
