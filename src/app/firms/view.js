import { notFound } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FirmListing from '@/components/FirmListing';
import { getFirmsPage, toCard } from '@/lib/data';
import { LISTING_PAGE_SIZE } from '@/lib/seo';
import { CategoryPageViewTracker } from '@/components/AnalyticsTracker';

// Shared by /firms (page 1) and /firms/page/[page].

export function firmsMetadata(page = 1) {
  return {
    title: page > 1 ? `All Accounting and Finance Firms, page ${page}` : 'All Accounting, Tax and Finance Firms',
    description:
      'Every firm in the FindFinancePros directory: accounting, tax, bookkeeping, controller and fractional CFO firms across the United States and Canada.',
    alternates: { canonical: page > 1 ? `/firms/page/${page}` : '/firms' },
  };
}

export default async function FirmsView({ page = 1 }) {
  const { firms, total } = await getFirmsPage({ page, pageSize: LISTING_PAGE_SIZE });
  const totalPages = Math.max(1, Math.ceil(total / LISTING_PAGE_SIZE));
  if (page > totalPages) return notFound();

  return (
    <>
      <CategoryPageViewTracker type="all_firms" slug="all" />
      <Navbar />

      <section className="hero-gradient text-white py-14 md:py-20">
        <div className="max-w-6xl mx-auto px-6">
          <p className="text-warm-300 font-body text-sm uppercase tracking-wider mb-2">
            <Link href="/" className="hover:text-white transition-colors">Home</Link> /{' '}
            {page > 1 ? (
              <Link href="/firms" className="hover:text-white transition-colors">All Firms</Link>
            ) : (
              'All Firms'
            )}
          </p>
          <h1 className="font-display text-3xl md:text-5xl mb-3">
            Browse All <span className="text-warm-300">Firms</span>
            {page > 1 && <span className="block text-xl md:text-2xl mt-2 text-white/80">Page {page} of {totalPages}</span>}
          </h1>
          <p className="text-white/80 font-body text-lg">
            Explore all finance professionals listed in our directory across the United States and Canada.
          </p>
          <p className="text-white/60 font-body text-sm mt-3">
            {total.toLocaleString('en-US')} firm{total !== 1 ? 's' : ''} listed
          </p>
        </div>
      </section>

      <section className="py-12 md:py-16">
        <div className="max-w-6xl mx-auto px-6">
          <FirmListing
            pros={firms.map(toCard)}
            total={total}
            page={page}
            pageSize={LISTING_PAGE_SIZE}
            basePath="/firms"
          />
        </div>
      </section>

      <Footer />
    </>
  );
}
