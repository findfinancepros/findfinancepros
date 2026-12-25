import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ProfessionalCard from '@/components/ProfessionalCard';
import SearchBar from '@/components/SearchBar';
import {
  getFirmFacets,
  getFeaturedFirms,
  getAllCities,
  getAllServices,
  getAllIndustries,
  getAllBlogPosts,
} from '@/lib/data';

export const revalidate = 3600;

// The canonical used to sit in the root layout, so every page that didn't set
// its own (the 404 page, for one) declared the home page as its canonical.
export const metadata = {
  alternates: { canonical: '/' },
};

export default async function Home() {
  const [featured, allFirms, cities, services, industries, posts] = await Promise.all([
    getFeaturedFirms(),
    getFirmFacets(),
    getAllCities(),
    getAllServices(),
    getAllIndustries(),
    getAllBlogPosts(),
  ]);

  // The four newest guides.
  const guides = posts.filter((p) => p.category === 'guides').slice(0, 4);

  // Stats — use the cities table as single source of truth so the homepage
  // and /cities page never drift apart.
  const firmCount = allFirms.length;
  const cityCount = cities.length;
  const industryCount = industries.length;

  // Firm counts per taxonomy slug
  const cityFirmCounts = allFirms.reduce((acc, f) => {
    if (f.city) acc[f.city] = (acc[f.city] || 0) + 1;
    return acc;
  }, {});
  const serviceFirmCounts = allFirms.reduce((acc, f) => {
    (f.services || []).forEach((s) => {
      acc[s] = (acc[s] || 0) + 1;
    });
    return acc;
  }, {});
  const industryFirmCounts = allFirms.reduce((acc, f) => {
    (f.industries || []).forEach((s) => {
      acc[s] = (acc[s] || 0) + 1;
    });
    return acc;
  }, {});

  // Top industries by firm count
  const topIndustries = [...industries]
    .sort((a, b) => (industryFirmCounts[b.slug] || 0) - (industryFirmCounts[a.slug] || 0))
    .slice(0, 8);

  // Featured services — fixed order, shown on the homepage. /services still lists all.
  const featuredServiceSlugs = [
    'audit-assurance',
    'tax-advisory',
    'bookkeeping',
    'fpa-consulting',
    'fractional-cfo',
    'controller-services',
    'quality-of-earnings',
    'power-bi-automation',
  ];
  const servicesBySlug = new Map(services.map((s) => [s.slug, s]));
  const featuredServices = featuredServiceSlugs
    .map((slug) => servicesBySlug.get(slug))
    .filter(Boolean);

  // Top cities per country by firm count (8 each)
  const canadaCitiesTop = cities
    .filter((c) => c.country === 'Canada')
    .sort((a, b) => (cityFirmCounts[b.slug] || 0) - (cityFirmCounts[a.slug] || 0))
    .slice(0, 8);
  const usCitiesTop = cities
    .filter((c) => c.country === 'United States')
    .sort((a, b) => (cityFirmCounts[b.slug] || 0) - (cityFirmCounts[a.slug] || 0))
    .slice(0, 8);

  return (
    <>
      <Navbar />

      {/* Hero */}
      <section className="hero-gradient text-white py-20 md:py-28">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <h1 className="font-display text-4xl md:text-6xl leading-tight mb-6 fade-in">
            Find an <span className="text-warm-300">Accounting, Tax or CFO Firm</span> for Your Business
          </h1>
          <p className="font-body text-lg md:text-xl text-white/80 max-w-2xl mx-auto mb-8 fade-in stagger-1">
            Compare accountants, bookkeepers, tax firms and fractional CFOs by city and service across the United States and Canada.
          </p>
          <div className="max-w-xl mx-auto fade-in stagger-2">
            <SearchBar />
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="bg-warm-50 border-y border-warm-100 py-8 md:py-10">
        <div className="max-w-5xl mx-auto px-6">
          <div className="grid grid-cols-3 gap-4 md:gap-8 text-center">
            <Link href="/firms" className="group">
              <div className="font-display text-3xl md:text-5xl text-warm-600 group-hover:text-warm-700 mb-1 transition-colors">
                {firmCount.toLocaleString()}
              </div>
              <div className="text-xs md:text-sm uppercase tracking-wider text-brand-600 group-hover:text-brand-800 font-medium transition-colors">
                Firms
              </div>
            </Link>
            <Link href="/cities" className="group border-x border-warm-200">
              <div className="font-display text-3xl md:text-5xl text-warm-600 group-hover:text-warm-700 mb-1 transition-colors">
                {cityCount.toLocaleString()}
              </div>
              <div className="text-xs md:text-sm uppercase tracking-wider text-brand-600 group-hover:text-brand-800 font-medium transition-colors">
                {cityCount === 1 ? 'City' : 'Cities'}
              </div>
            </Link>
            <Link href="/industries" className="group">
              <div className="font-display text-3xl md:text-5xl text-warm-600 group-hover:text-warm-700 mb-1 transition-colors">
                {industryCount.toLocaleString()}
              </div>
              <div className="text-xs md:text-sm uppercase tracking-wider text-brand-600 group-hover:text-brand-800 font-medium transition-colors">
                Industries Served
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Professionals */}
      {featured.length > 0 && (
        <section className="py-16 md:py-20">
          <div className="max-w-6xl mx-auto px-6">
            <h2 className="font-display text-3xl text-brand-950 mb-2">Featured Professionals</h2>
            <p className="text-brand-600 font-body mb-8">Firms with featured listings on FindFinancePros</p>
            <div className="grid md:grid-cols-2 gap-6">
              {featured.map((pro) => (
                <ProfessionalCard key={pro.slug} pro={pro} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Services */}
      <section id="services" className="py-16 md:py-20 bg-white">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="font-display text-3xl text-brand-950 mb-2">Browse by Service</h2>
          <p className="text-brand-600 font-body mb-8">Find the right type of finance support for your business</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {featuredServices.map((service) => {
              const count = serviceFirmCounts[service.slug] || 0;
              return (
                <Link
                  key={service.slug}
                  href={`/service/${service.slug}`}
                  className="group p-6 bg-warm-50 rounded-xl border border-warm-100 card-hover"
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <h3 className="font-display text-lg text-brand-950 group-hover:text-brand-600 transition-colors">
                      {service.label}
                    </h3>
                    <span className="text-xs font-medium text-warm-700 bg-white border border-warm-200 rounded-full px-2 py-0.5 whitespace-nowrap">
                      {count} firm{count === 1 ? '' : 's'}
                    </span>
                  </div>
                  <p className="text-sm text-brand-700 leading-relaxed line-clamp-3">
                    {service.description}
                  </p>
                </Link>
              );
            })}
          </div>
          <div className="mt-8 text-center">
            <Link
              href="/services"
              className="inline-block text-brand-600 hover:text-brand-800 font-medium text-sm"
            >
              View All Services →
            </Link>
          </div>
        </div>
      </section>

      {/* Guides */}
      {guides.length > 0 && (
        <section id="guides" className="py-16 md:py-20">
          <div className="max-w-6xl mx-auto px-6">
            <h2 className="font-display text-3xl text-brand-950 mb-2">Costs and Tax Season Guides</h2>
            <p className="text-brand-600 font-body mb-8">What firms charge, how to choose one and when returns are due</p>
            <div className="grid sm:grid-cols-2 gap-4">
              {guides.map((post) => (
                <Link
                  key={post.slug}
                  href={`/blog/${post.slug}`}
                  className="group p-6 bg-white rounded-xl border border-brand-100 card-hover"
                >
                  <h3 className="font-display text-lg text-brand-950 group-hover:text-brand-600 transition-colors mb-2">
                    {post.title}
                  </h3>
                  <p className="text-sm text-brand-700 leading-relaxed">{post.metaDescription}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Industries */}
      <section id="industries" className="py-16 md:py-20">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="font-display text-3xl text-brand-950 mb-2">Browse by Industry</h2>
          <p className="text-brand-600 font-body mb-8">Find firms that list your sector among the ones they serve</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {topIndustries.map((industry) => {
              const count = industryFirmCounts[industry.slug] || 0;
              return (
                <Link
                  key={industry.slug}
                  href={`/industry/${industry.slug}`}
                  className="group p-6 bg-warm-50 rounded-xl border border-warm-100 card-hover"
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <h3 className="font-display text-lg text-brand-950 group-hover:text-brand-600 transition-colors">
                      {industry.label}
                    </h3>
                    <span className="text-xs font-medium text-warm-700 bg-white border border-warm-200 rounded-full px-2 py-0.5 whitespace-nowrap">
                      {count} firm{count === 1 ? '' : 's'}
                    </span>
                  </div>
                  <p className="text-sm text-brand-700 leading-relaxed line-clamp-3">
                    {industry.description}
                  </p>
                </Link>
              );
            })}
          </div>
          <div className="mt-8 text-center">
            <Link
              href="/industries"
              className="inline-block text-brand-600 hover:text-brand-800 font-medium text-sm"
            >
              View All Industries →
            </Link>
          </div>
        </div>
      </section>

      {/* Cities */}
      <section id="cities" className="py-16 md:py-20 bg-white">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="font-display text-3xl text-brand-950 mb-2">Browse by City</h2>
          <p className="text-brand-600 font-body mb-8">Accounting, tax and finance firms in major markets across North America</p>

          <div className="mb-8">
            <h3 className="text-sm uppercase tracking-wider text-brand-500 font-medium mb-4">Canada</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {canadaCitiesTop.map((city) => {
                const count = cityFirmCounts[city.slug] || 0;
                return (
                  <Link
                    key={city.slug}
                    href={`/city/${city.slug}`}
                    className="bg-white rounded-lg px-5 py-3 border border-brand-100 hover:border-brand-300 hover:shadow-md transition-all text-sm font-medium text-brand-800 flex items-center justify-between gap-2"
                  >
                    <span>
                      {city.label}
                      <span className="text-brand-400 ml-1 text-xs">{city.province}</span>
                    </span>
                    <span className="text-xs text-warm-600 font-semibold">{count}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="text-sm uppercase tracking-wider text-brand-500 font-medium mb-4">United States</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {usCitiesTop.map((city) => {
                const count = cityFirmCounts[city.slug] || 0;
                return (
                  <Link
                    key={city.slug}
                    href={`/city/${city.slug}`}
                    className="bg-white rounded-lg px-5 py-3 border border-brand-100 hover:border-brand-300 hover:shadow-md transition-all text-sm font-medium text-brand-800 flex items-center justify-between gap-2"
                  >
                    <span>
                      {city.label}
                      <span className="text-brand-400 ml-1 text-xs">{city.province}</span>
                    </span>
                    <span className="text-xs text-warm-600 font-semibold">{count}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="mt-8 text-center">
            <Link
              href="/cities"
              className="inline-block text-brand-600 hover:text-brand-800 font-medium text-sm"
            >
              View All Cities →
            </Link>
          </div>
        </div>
      </section>

      {/* CTA / Contact */}
      <section id="contact" className="py-16 md:py-20 hero-gradient text-white">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <h2 className="font-display text-3xl md:text-4xl mb-4">
            Need Help Finding the Right <span className="text-warm-300">Firm</span>?
          </h2>
          <p className="text-white/80 font-body mb-8 text-lg">
            Tell us what you need and we&rsquo;ll pass your request to up to three firms. Free, no obligation.
          </p>
          <Link
            href="/get-matched"
            className="inline-block bg-warm-500 hover:bg-warm-600 text-white font-medium px-10 py-4 rounded-lg transition-colors text-base"
          >
            Get Matched
          </Link>
        </div>
      </section>

      {/* Are You a Finance Professional? */}
      <section className="py-16 md:py-20">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <h2 className="font-display text-3xl text-brand-950 mb-4">Do You Run an Accounting or Finance Firm?</h2>
          <p className="text-brand-700 font-body mb-8 text-lg leading-relaxed">
            Add your firm to the FindFinancePros directory so business owners can find you. A basic listing is free.
          </p>
          <Link
            href="/submit"
            className="inline-block bg-brand-600 hover:bg-brand-700 text-white font-medium px-10 py-4 rounded-lg transition-colors text-base"
          >
            List Your Firm
          </Link>
        </div>
      </section>

      <Footer />
    </>
  );
}
