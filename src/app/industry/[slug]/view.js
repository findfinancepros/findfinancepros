import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FirmListing from '@/components/FirmListing';
import JsonLd from '@/components/JsonLd';
import { collectionPage, firmListItem } from '@/lib/structuredData';
import PageIntro from '@/components/PageIntro';
import {
  getIndustryBySlug,
  getFirmsPage,
  getFirmFacets,
  getAllCities,
  getAllServices,
  toCard,
} from '@/lib/data';
import { industryIntro, trimDescription } from '@/lib/intros';
import { pageTitle } from '@/lib/titles';
import { isCategoryIndexable, LISTING_PAGE_SIZE, latestUpdate, NOINDEX } from '@/lib/seo';
import Link from 'next/link';
import { CategoryPageViewTracker } from '@/components/AnalyticsTracker';

// Shared by /industry/[slug] (page 1) and /industry/[slug]/page/[page].

export async function industryMetadata(slug, page = 1) {
  const [industry, facets] = await Promise.all([getIndustryBySlug(slug), getFirmFacets()]);
  if (!industry) return {};
  const count = facets.filter((f) => f.industries.includes(industry.slug)).length;
  const base = `/industry/${industry.slug}`;
  const path = page > 1 ? `${base}/page/${page}` : base;
  const title =
    page > 1
      ? `Accounting Firms for ${industry.label}, page ${page}`
      : `Accounting and Finance Firms for ${industry.label}`;
  const description = trimDescription(
    count > 0
      ? `Compare ${count.toLocaleString('en-US')} finance firms serving the ${industry.label.toLowerCase()} industry across the United States and Canada. ${industry.description || ''}`
      : `${industry.description || ''} Browse finance professionals serving the ${industry.label.toLowerCase()} industry.`
  );
  return {
    title: pageTitle(title),
    description,
    alternates: { canonical: path },
    ...(isCategoryIndexable(count) ? {} : NOINDEX),
  };
}

export default async function IndustryView({ slug, page = 1 }) {
  const [industry, { firms, total }, facets, services, cities] = await Promise.all([
    getIndustryBySlug(slug),
    getFirmsPage({ industry: slug, page, pageSize: LISTING_PAGE_SIZE }),
    getFirmFacets(),
    getAllServices(),
    getAllCities(),
  ]);
  if (!industry) return notFound();
  const totalPages = Math.max(1, Math.ceil(total / LISTING_PAGE_SIZE));
  if (page > totalPages) return notFound();

  const basePath = `/industry/${industry.slug}`;
  const intro = page === 1 ? industryIntro(industry, facets, cities, services) : [];
  const pros = firms.map(toCard);

  const updated = latestUpdate(facets.filter((f) => f.industries.includes(industry.slug)));
  const jsonLd = collectionPage({
    path: page > 1 ? `${basePath}/page/${page}` : basePath,
    name: `Accounting and finance firms for ${industry.label}${page > 1 ? `, page ${page}` : ''}`,
    description: intro[0] || industry.description,
    numberOfItems: total,
    items: firms.map((p, i) => firmListItem(p, (page - 1) * LISTING_PAGE_SIZE + 1 + i)),
    dateModified: updated,
    crumbs: [
      { name: 'Home', path: '/' },
      { name: 'Industries', path: '/industries' },
      { name: industry.label, path: basePath },
      ...(page > 1 ? [{ name: `Page ${page}`, path: `${basePath}/page/${page}` }] : []),
    ],
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <CategoryPageViewTracker type="industry" slug={industry.slug} />
      <Navbar />

      <section className="hero-gradient text-white py-14 md:py-20">
        <div className="max-w-6xl mx-auto px-6">
          <p className="text-warm-300 font-body text-sm uppercase tracking-wider mb-2">
            <Link href="/" className="hover:text-white transition-colors">Home</Link> /{' '}
            <Link href="/industries" className="hover:text-white transition-colors">Industries</Link>
            {page > 1 && (
              <>
                {' '}/{' '}
                <Link href={basePath} className="hover:text-white transition-colors">{industry.label}</Link>
              </>
            )}
          </p>
          <h1 className="font-display text-3xl md:text-5xl mb-3">
            Accounting and Finance Firms for <span className="text-warm-300">{industry.label}</span>
            {page > 1 && <span className="block text-xl md:text-2xl mt-2 text-white/80">Page {page} of {totalPages}</span>}
          </h1>
          <p className="text-white/80 font-body text-lg max-w-2xl">
            {industry.description}
          </p>
          <p className="text-white/60 font-body text-sm mt-3">
            {total.toLocaleString('en-US')} firm{total !== 1 ? 's' : ''} listed
          </p>
        </div>
      </section>

      <PageIntro paragraphs={intro} updated={page === 1 ? updated : undefined} />

      <section className="py-12 md:py-16">
        <div className="max-w-6xl mx-auto px-6">
          {total > 0 ? (
            <FirmListing
              pros={pros}
              total={total}
              page={page}
              pageSize={LISTING_PAGE_SIZE}
              basePath={basePath}
            />
          ) : (
            <div className="text-center py-16">
              <h2 className="font-display text-2xl text-brand-950 mb-3">
                No {industry.label.toLowerCase()} professionals listed yet
              </h2>
              <p className="text-brand-600 font-body mb-6">
                Do you serve the {industry.label.toLowerCase()} industry? Be the first to list your practice.
              </p>
              <a
                href={`mailto:fahad@findfinancepros.com?subject=List%20My%20Practice%20-%20${industry.label}`}
                className="inline-block bg-brand-600 hover:bg-brand-700 text-white font-medium px-8 py-3 rounded-lg transition-colors"
              >
                List Your Practice
              </a>
            </div>
          )}
        </div>
      </section>

      {/* Browse by Service — internal linking */}
      <section className="py-12 md:py-16 bg-white">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="font-display text-2xl text-brand-950 mb-6">
            Related Services
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {services.map((service) => (
              <Link
                key={service.slug}
                href={`/service/${service.slug}`}
                className="bg-warm-50 rounded-lg px-5 py-3 border border-warm-100 hover:border-warm-300 transition-all text-sm font-medium text-brand-800"
              >
                {service.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Browse by City — internal linking */}
      <section className="py-12 md:py-16">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="font-display text-2xl text-brand-950 mb-6">
            Find {industry.label} Firms by City
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {cities.map((city) => (
              <Link
                key={city.slug}
                href={`/city/${city.slug}`}
                className="bg-warm-50 rounded-lg px-5 py-3 border border-warm-100 hover:border-warm-300 transition-all text-sm font-medium text-brand-800"
              >
                {city.label}
                <span className="text-brand-400 ml-1 text-xs">{city.province}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}
