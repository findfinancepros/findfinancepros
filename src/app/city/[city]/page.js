import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FirmGrid from '@/components/FirmGrid';
import {
  getAllCities,
  getCityBySlug,
  getFirmsByCity,
  getAllServices,
  getCityServiceCombinations,
  getFirmFacets,
  getAllIndustries,
  toCard,
} from '@/lib/data';
import PageIntro from '@/components/PageIntro';
import { cityIntro, trimDescription } from '@/lib/intros';
import { isCategoryIndexable, latestUpdate, NOINDEX } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import { collectionPage, firmListItem } from '@/lib/structuredData';
import Link from 'next/link';
import { CategoryPageViewTracker } from '@/components/AnalyticsTracker';

export const revalidate = 3600;

export async function generateStaticParams() {
  const cities = await getAllCities();
  return cities.map((city) => ({ city: city.slug }));
}

export async function generateMetadata(props) {
  const params = await props.params;
  const [city, facets] = await Promise.all([getCityBySlug(params.city), getFirmFacets()]);
  if (!city) return {};
  const count = facets.filter((f) => f.city === city.slug).length;

  return {
    title: `Finance Professionals in ${city.label}, ${city.province}`,
    description: trimDescription(
      count > 0
        ? `Compare ${count} accounting, tax and finance firm${count === 1 ? '' : 's'} in ${city.label}, ${city.province}: fractional CFOs, controllers, bookkeepers and tax advisors.`
        : `Find fractional CFOs, FP&A consultants, controllers, and bookkeeping firms in ${city.label}, ${city.province}.`
    ),
    alternates: { canonical: `/city/${city.slug}` },
    // A city with one or two firms is an almost empty template; keep it live
    // for visitors but out of the index until more firms are listed.
    ...(isCategoryIndexable(count) ? {} : NOINDEX),
  };
}

export default async function CityPage(props) {
  const params = await props.params;
  const [city, pros, allServices, { byCity }, facets, allIndustries] = await Promise.all([
    getCityBySlug(params.city),
    getFirmsByCity(params.city),
    getAllServices(),
    getCityServiceCombinations(),
    getFirmFacets(),
    getAllIndustries(),
  ]);
  if (!city) return notFound();
  const intro = cityIntro(city, facets, allServices, allIndustries);

  const serviceSet = byCity.get(city.slug) || new Set();
  const servicesInCity = allServices.filter((s) => serviceSet.has(s.slug));

  const updated = latestUpdate(pros);
  const jsonLd = collectionPage({
    path: `/city/${city.slug}`,
    name: `Finance Professionals in ${city.label}, ${city.province}`,
    description: intro[0] || `Directory of finance professionals in ${city.label}, ${city.province}`,
    numberOfItems: pros.length,
    items: pros.map((p, i) => firmListItem(p, i + 1, { '@type': 'City', name: city.label })),
    dateModified: updated,
    crumbs: [
      { name: 'Home', path: '/' },
      { name: 'Cities', path: '/cities' },
      { name: city.label, path: `/city/${city.slug}` },
    ],
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <CategoryPageViewTracker type="city" slug={city.slug} />
      <Navbar />

      <section className="hero-gradient text-white py-14 md:py-20">
        <div className="max-w-6xl mx-auto px-6">
          <p className="text-warm-300 font-body text-sm uppercase tracking-wider mb-2">
            <Link href="/" className="hover:text-white transition-colors">Home</Link> /{' '}
            <Link href="/cities" className="hover:text-white transition-colors">Cities</Link>
          </p>
          <h1 className="font-display text-3xl md:text-5xl mb-3">
            Finance Professionals in <span className="text-warm-300">{city.label}</span>
          </h1>
          <p className="text-white/80 font-body text-lg">
            {city.province}, {city.country} · {pros.length} professional{pros.length !== 1 ? 's' : ''} listed
          </p>
        </div>
      </section>

      <PageIntro paragraphs={intro} updated={updated} />

      <section className="py-12 md:py-16">
        <div className="max-w-6xl mx-auto px-6">
          {pros.length > 0 ? (
            // pageSize covers the largest city (37 firms today) so every firm
            // in the city is a plain link in the server-rendered page.
            <FirmGrid pros={pros.map(toCard)} pageSize={48} />
          ) : (
            <div className="text-center py-16">
              <h2 className="font-display text-2xl text-brand-950 mb-3">No listings in {city.label} yet</h2>
              <p className="text-brand-600 font-body mb-6">
                Are you a finance professional in {city.label}? Be the first to list your practice.
              </p>
              <a
                href={`mailto:fahad@findfinancepros.com?subject=List%20My%20Practice%20-%20${encodeURIComponent(city.label)}`}
                className="inline-block bg-brand-600 hover:bg-brand-700 text-white font-medium px-8 py-3 rounded-lg transition-colors"
              >
                List Your Practice
              </a>
            </div>
          )}
        </div>
      </section>

      {servicesInCity.length > 0 && (
        <section className="py-12 md:py-16 bg-white">
          <div className="max-w-6xl mx-auto px-6">
            <h2 className="font-display text-2xl text-brand-950 mb-6">
              Finance Services in {city.label}
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {servicesInCity.map((service) => (
                <Link
                  key={service.slug}
                  href={`/city/${city.slug}/${service.slug}`}
                  className="p-4 bg-warm-50 rounded-lg border border-warm-100 hover:border-warm-300 transition-all text-sm"
                >
                  <span className="font-medium text-brand-800">{service.label}</span>
                  <span className="text-brand-500 block mt-1">in {city.label}</span>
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
