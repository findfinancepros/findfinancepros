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
import { isCityIndexable, latestUpdate, NOINDEX } from '@/lib/seo';
import { pageTitle, regionCode, serviceFirms } from '@/lib/titles';
import { cityGuide } from '@/content/cities';
import { CityGuideTop, CityGuideBottom } from '@/components/CityGuide';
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
  const guide = cityGuide(city.slug);
  if (guide) {
    return {
      title: pageTitle(guide.title),
      description: guide.metaDescription.replaceAll('{count}', String(count)),
      alternates: { canonical: `/city/${city.slug}` },
      ...(isCityIndexable(count) ? {} : NOINDEX),
    };
  }

  return {
    title: pageTitle(`Accounting and Tax Firms in ${city.label}, ${regionCode(city.province)}`),
    description: trimDescription(
      count > 0
        ? `Compare ${count} accounting, tax and bookkeeping firm${count === 1 ? '' : 's'} in ${city.label}, ${city.province} by service and industry, with contact details for each.`
        : `Accounting, tax and bookkeeping firms in ${city.label}, ${city.province}.`
    ),
    alternates: { canonical: `/city/${city.slug}` },
    // A city with fewer than five firms is an almost empty template; keep it
    // live for visitors but out of the index until more firms are listed.
    ...(isCityIndexable(count) ? {} : NOINDEX),
  };
}

export default async function CityPage(props) {
  const params = await props.params;
  const [city, pros, allServices, { byCity }, facets, allIndustries, allCities] = await Promise.all([
    getCityBySlug(params.city),
    getFirmsByCity(params.city),
    getAllServices(),
    getCityServiceCombinations(),
    getFirmFacets(),
    getAllIndustries(),
    getAllCities(),
  ]);
  if (!city) return notFound();
  const intro = cityIntro(city, facets, allServices, allIndustries);
  const guide = cityGuide(city.slug);
  const nearby = (guide?.nearby || [])
    .map((slug) => {
      const row = allCities.find((c) => c.slug === slug);
      return row && { slug, label: row.label, count: facets.filter((f) => f.city === slug).length };
    })
    .filter((c) => c && c.count > 0);

  const serviceSet = byCity.get(city.slug) || new Set();
  const servicesInCity = allServices.filter((s) => serviceSet.has(s.slug));

  const updated = latestUpdate(pros);
  const jsonLd = collectionPage({
    path: `/city/${city.slug}`,
    name: `Accounting and tax firms in ${city.label}, ${city.province}`,
    description: intro[0] || `Directory of accounting and tax firms in ${city.label}, ${city.province}`,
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
            {guide ? guide.h1 : <>Accounting and Tax Firms in <span className="text-warm-300">{city.label}</span></>}
          </h1>
          <p className="text-white/80 font-body text-lg">
            {city.province}, {city.country} · {pros.length} firm{pros.length !== 1 ? 's' : ''} listed
          </p>
        </div>
      </section>

      {guide ? (
        <CityGuideTop guide={guide} city={city} pros={pros} />
      ) : (
        <PageIntro paragraphs={intro} updated={updated} />
      )}

      <section id="firms" className="py-12 md:py-16 scroll-mt-16">
        <div className="max-w-6xl mx-auto px-6">
          {guide && <h2 className="font-display text-2xl text-brand-950 mb-6">All {pros.length} firms</h2>}
          {pros.length > 0 ? (
            // pageSize covers the largest city (37 firms today) so every firm
            // in the city is a plain link in the server-rendered page.
            <FirmGrid pros={pros.map(toCard)} pageSize={48} />
          ) : (
            <div className="text-center py-16">
              <h2 className="font-display text-2xl text-brand-950 mb-3">No listings in {city.label} yet</h2>
              <p className="text-brand-600 font-body mb-6">
                Do you run a firm in {city.label}? Be the first to list your practice.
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

      {guide && <CityGuideBottom guide={guide} city={city} pros={pros} nearby={nearby} />}

      {servicesInCity.length > 0 && (
        <section className="py-12 md:py-16 bg-white">
          <div className="max-w-6xl mx-auto px-6">
            <h2 className="font-display text-2xl text-brand-950 mb-6">
              Browse {city.label} by service
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {servicesInCity.map((service) => (
                <Link
                  key={service.slug}
                  href={`/city/${city.slug}/${service.slug}`}
                  className="p-4 bg-warm-50 rounded-lg border border-warm-100 hover:border-warm-300 transition-all text-sm"
                >
                  <span className="font-medium text-brand-800">{serviceFirms(service)}</span>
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
