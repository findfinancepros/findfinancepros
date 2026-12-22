import { notFound } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ClaimFlow from '@/components/firm/ClaimFlow';
import { getFirmBySlug } from '@/lib/data';
import { claimsEnabled } from '@/lib/claims/config';
import { websiteDomain } from '@/lib/claims/domain';
import { LEGAL } from '@/lib/legal';

export const dynamic = 'force-dynamic';

export async function generateMetadata(props) {
  const { slug } = await props.params;
  const pro = await getFirmBySlug(slug);
  return {
    title: pro ? `Claim ${pro.name}` : 'Claim your listing',
    robots: { index: false, follow: false },
  };
}

export default async function ClaimPage(props) {
  const { slug } = await props.params;
  const pro = await getFirmBySlug(slug);
  if (!pro) return notFound();
  const enabled = claimsEnabled();

  return (
    <>
      <Navbar />
      <section className="hero-gradient text-white py-12 md:py-16">
        <div className="max-w-3xl mx-auto px-6">
          <p className="text-warm-300 font-body text-sm uppercase tracking-wider mb-2">
            <Link href={`/professional/${pro.slug}`} className="hover:text-white transition-colors">{pro.name}</Link> / Claim
          </p>
          <h1 className="font-display text-3xl md:text-4xl mb-2">Claim your free listing</h1>
          <p className="text-white/80 font-body">{pro.name} · {pro.cityLabel}, {pro.province}</p>
        </div>
      </section>
      <section className="py-10 md:py-14">
        <div className="max-w-3xl mx-auto px-6">
          {enabled ? (
            <ClaimFlow
              firm={{
                slug: pro.slug,
                name: pro.name,
                websiteDomain: websiteDomain(pro.website),
                cityLabel: pro.cityLabel,
                province: pro.province,
              }}
            />
          ) : (
            <div className="bg-white rounded-xl p-8 border border-brand-100">
              <h2 className="font-display text-2xl text-brand-950 mb-3">Listing claims open soon</h2>
              <p className="text-brand-700 leading-relaxed">
                Soon you will be able to claim this listing, update it and see the requests sent to you. Until then, to
                correct or remove it, email{' '}
                <a href={`mailto:${LEGAL.listingsEmail}`} className="underline">{LEGAL.listingsEmail}</a> or see{' '}
                <Link href="/corrections" className="underline">Corrections and removals</Link>.
              </p>
            </div>
          )}
        </div>
      </section>
      <Footer />
    </>
  );
}
