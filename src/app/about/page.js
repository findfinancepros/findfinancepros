import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { H2, P, UL, A, Email } from '@/components/legal/LegalPage';
import { LEGAL } from '@/lib/legal';
import { getFirmFacets } from '@/lib/data';
import { pageTitle } from '@/lib/titles';

export const revalidate = 3600;

export const metadata = {
  title: pageTitle('About FindFinancePros'),
  description:
    'Who runs FindFinancePros, how firms get listed, what we check and what we do not, and how the site makes money.',
  alternates: { canonical: '/about' },
};

export default async function AboutPage() {
  const facets = await getFirmFacets();
  const n = (x) => x.toLocaleString('en-US');
  const us = facets.filter((f) => f.country === 'United States').length;
  const ca = facets.filter((f) => f.country === 'Canada').length;

  return (
    <>
      <Navbar />

      <section className="hero-gradient text-white py-14 md:py-20">
        <div className="max-w-3xl mx-auto px-6">
          <p className="text-warm-300 font-body text-sm uppercase tracking-wider mb-2">
            <Link href="/" className="hover:text-white transition-colors">Home</Link> / About
          </p>
          <h1 className="font-display text-3xl md:text-5xl mb-3">About FindFinancePros</h1>
          <p className="text-white/80 font-body text-lg">
            A free directory of {n(facets.length)} accounting, tax and finance firms: {n(us)} in the United States and{' '}
            {n(ca)} in Canada.
          </p>
        </div>
      </section>

      <section className="py-12 md:py-16">
        <div className="max-w-3xl mx-auto px-6">
          <div className="bg-white border border-brand-100 rounded-xl p-6 md:p-10">
            <H2 id="who">Who runs it</H2>
            <P>
              FindFinancePros is run by {LEGAL.legalEntity}, a finance and accounting management consulting firm in Toronto
              led by Fahad Younus. {LEGAL.legalEntity} also has a listing here, which is marked Featured.
            </P>

            <H2 id="listings">How firms get listed</H2>
            <UL>
              <li>We add firms from public sources, such as their own websites.</li>
              <li>Firms can <A href="/submit">list themselves</A> for free.</li>
              <li>A firm can claim its listing and keep the details up to date. Claimed listings say so.</li>
            </UL>

            <H2 id="checks">What we check, and what we don&rsquo;t</H2>
            <P>
              We don&rsquo;t verify licences, credentials or the quality of a firm&rsquo;s work, and a listing isn&rsquo;t a
              recommendation. There are no reviews or star ratings. A firm&rsquo;s place in a list isn&rsquo;t a ranking.
              Before you hire, check the licence with the state board or provincial body. Our city pages and guides link to
              those registers.
            </P>
            <P>
              When a page shows a firm&rsquo;s price, we read it on that firm&rsquo;s own website and link to it. Prices
              change, so confirm with the firm. If you spot a mistake, <A href="/corrections">tell us</A>.
            </P>

            <H2 id="requests">What happens when you ask for help</H2>
            <P>
              If you <A href="/get-matched">tell us what you need</A>, we pass your request to up to three listed firms that
              offer it, nearest first. Featured firms come first, and that includes {LEGAL.legalEntity} when it fits. You
              don&rsquo;t pay for this.
            </P>

            <H2 id="contact">Contact</H2>
            <P>
              Email <Email k="listingsEmail" />, or see the <A href="/contact">contact page</A>.
            </P>
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}
