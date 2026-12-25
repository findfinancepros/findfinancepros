import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FirmListing from '@/components/FirmListing';
import JsonLd from '@/components/JsonLd';
import { collectionPage, firmListItem } from '@/lib/structuredData';
import PageIntro from '@/components/PageIntro';
import {
  getServiceBySlug,
  getFirmsPage,
  getFirmFacets,
  getAllCities,
  getAllServices,
  getCityServiceCombinations,
  toCard,
} from '@/lib/data';
import { serviceIntro, trimDescription } from '@/lib/intros';
import { pageTitle, serviceFirms } from '@/lib/titles';
import { isCategoryIndexable, LISTING_PAGE_SIZE, latestUpdate, NOINDEX } from '@/lib/seo';
import Link from 'next/link';
import { CategoryPageViewTracker } from '@/components/AnalyticsTracker';

// Shared by /service/[slug] (page 1) and /service/[slug]/page/[page].

export async function serviceMetadata(slug, page = 1) {
  const [service, facets] = await Promise.all([getServiceBySlug(slug), getFirmFacets()]);
  if (!service) return {};
  const count = facets.filter((f) => f.services.includes(service.slug)).length;
  const base = `/service/${service.slug}`;
  const path = page > 1 ? `${base}/page/${page}` : base;
  const title =
    page > 1
      ? `${serviceFirms(service)}, page ${page}`
      : `${serviceFirms(service)} in the US and Canada`;
  const description = trimDescription(
    count > 0
      ? `Compare ${count.toLocaleString('en-US')} ${service.label.toLowerCase()} firms across the United States and Canada. ${service.description || ''}`
      : `${service.description || ''} Browse ${service.label.toLowerCase()} professionals across the United States and Canada.`
  );
  return {
    title: pageTitle(title),
    description,
    alternates: { canonical: path },
    // Services with fewer than three firms (six have none) are empty
    // templates; keep them reachable but out of the index.
    ...(isCategoryIndexable(count) ? {} : NOINDEX),
  };
}

export default async function ServiceView({ slug, page = 1 }) {
  const [service, { firms, total }, facets, cities, services, { byService, merged }] = await Promise.all([
    getServiceBySlug(slug),
    getFirmsPage({ service: slug, page, pageSize: LISTING_PAGE_SIZE }),
    getFirmFacets(),
    getAllCities(),
    getAllServices(),
    getCityServiceCombinations(),
  ]);
  if (!service) return notFound();
  const totalPages = Math.max(1, Math.ceil(total / LISTING_PAGE_SIZE));
  if (page > totalPages) return notFound();

  const basePath = `/service/${service.slug}`;
  // A city whose own page already lists these firms is linked directly.
  const citySet = byService.get(service.slug) || new Set();
  const cityHref = (c) =>
    merged.has(`${c.slug}|${service.slug}`) ? `/city/${c.slug}` : `/city/${c.slug}/${service.slug}`;
  const citiesForService = cities.filter(
    (c) => citySet.has(c.slug) || merged.has(`${c.slug}|${service.slug}`)
  );
  const intro = page === 1 ? serviceIntro(service, facets, cities, services) : [];
  const pros = firms.map(toCard);

  const updated = latestUpdate(facets.filter((f) => f.services.includes(service.slug)));
  const jsonLd = collectionPage({
    path: page > 1 ? `${basePath}/page/${page}` : basePath,
    name: `${serviceFirms(service)}${page > 1 ? `, page ${page}` : ''}`,
    description: intro[0] || service.description,
    numberOfItems: total,
    items: firms.map((p, i) => firmListItem(p, (page - 1) * LISTING_PAGE_SIZE + 1 + i)),
    dateModified: updated,
    crumbs: [
      { name: 'Home', path: '/' },
      { name: 'Services', path: '/services' },
      { name: service.label, path: basePath },
      ...(page > 1 ? [{ name: `Page ${page}`, path: `${basePath}/page/${page}` }] : []),
    ],
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <CategoryPageViewTracker type="service" slug={service.slug} />
      <Navbar />

      <section className="hero-gradient text-white py-14 md:py-20">
        <div className="max-w-6xl mx-auto px-6">
          <p className="text-warm-300 font-body text-sm uppercase tracking-wider mb-2">
            <Link href="/" className="hover:text-white transition-colors">Home</Link> /{' '}
            <Link href="/services" className="hover:text-white transition-colors">Services</Link>
            {page > 1 && (
              <>
                {' '}/{' '}
                <Link href={basePath} className="hover:text-white transition-colors">{service.label}</Link>
              </>
            )}
          </p>
          <h1 className="font-display text-3xl md:text-5xl mb-3">
            <span className="text-warm-300">{serviceFirms(service)}</span>{page === 1 && ' in the US and Canada'}
            {page > 1 && <span className="block text-xl md:text-2xl mt-2 text-white/80">Page {page} of {totalPages}</span>}
          </h1>
          <p className="text-white/80 font-body text-lg max-w-2xl">
            {service.description}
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
                No {service.label.toLowerCase()} professionals listed yet
              </h2>
              <p className="text-brand-600 font-body mb-6">
                Do you offer {service.label.toLowerCase()} services? Be the first to list your practice.
              </p>
              <a
                href={`mailto:fahad@findfinancepros.com?subject=List%20My%20Practice%20-%20${service.label}`}
                className="inline-block bg-brand-600 hover:bg-brand-700 text-white font-medium px-8 py-3 rounded-lg transition-colors"
              >
                List Your Practice
              </a>
            </div>
          )}
        </div>
      </section>

      {/* Browse by city for this service — internal linking */}
      {citiesForService.length > 0 && (
        <section className="py-12 md:py-16 bg-white">
          <div className="max-w-6xl mx-auto px-6">
            <h2 className="font-display text-2xl text-brand-950 mb-6">
              {serviceFirms(service)} by City
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {citiesForService.map((city) => (
                <Link
                  key={city.slug}
                  href={cityHref(city)}
                  className="bg-warm-50 rounded-lg px-5 py-3 border border-warm-100 hover:border-warm-300 transition-all text-sm font-medium text-brand-800"
                >
                  {city.label}
                  <span className="text-brand-400 ml-1 text-xs">{city.province}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <Footer />
    </>
  );
}
