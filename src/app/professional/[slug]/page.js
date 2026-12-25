import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { getFirmFacets, getFirmBySlug, getFirmsByCity, getCityServiceCombinations, getAllIndustries } from '@/lib/data';
import { industryChips, httpUrl } from '@/lib/industries';
import { firmTitle, metaFromText } from '@/lib/titles';
import Link from 'next/link';
import {
  FirmProfileViewTracker,
  ContactLink,
} from '@/components/AnalyticsTracker';
import FirmInquiryForm from '@/components/FirmInquiryForm';
import { isFirmIndexable, NOINDEX } from '@/lib/seo';
import { claimsEnabled } from '@/lib/claims/config';
import JsonLd from '@/components/JsonLd';
import { absoluteUrl, breadcrumbList, ORG_ID, WEBSITE_ID } from '@/lib/structuredData';

export const revalidate = 3600;

export async function generateStaticParams() {
  // Slugs only: selecting every column for all firms exceeds Next's 2MB
  // data-cache limit at build time.
  const firms = await getFirmFacets();
  return firms.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props) {
  const params = await props.params;
  const pro = await getFirmBySlug(params.slug);
  if (!pro) return {};

  const title = firmTitle(pro);
  const description = metaFromText(pro.longDescription || pro.description);

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/professional/${pro.slug}` },
    // Un-enriched profiles are contact details in a shared template, with
    // nothing to distinguish them from each other. Keep them live but out of
    // the index until the enrichment pipeline fills them in.
    ...(isFirmIndexable(pro) ? {} : NOINDEX),
    openGraph: {
      title,
      description,
      url: `/professional/${pro.slug}`,
      type: 'profile',
      siteName: 'Find Finance Pros',
      ...(pro.logoUrl ? { images: [{ url: pro.logoUrl }] } : {}),
    },
    twitter: { card: 'summary', title, description },
  };
}

export default async function ProfessionalPage(props) {
  const params = await props.params;
  const [pro, { byCity }, allIndustries] = await Promise.all([
    getFirmBySlug(params.slug),
    getCityServiceCombinations(),
    getAllIndustries(),
  ]);
  if (!pro) return notFound();

  const serviceLabels = pro.serviceLabels || [];
  const cityServices = byCity.get(pro.city) || new Set();
  const aboutParas = (pro.longDescription || pro.description || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  // A logo the firm uploaded itself. Logos collected from the web are not shown.
  const ownLogo = pro.claimed && /\/public\/firm-logos\//.test(pro.logoUrl || '') ? pro.logoUrl : null;

  // Related firms in the same city for internal linking / crawl depth.
  const cityFirms = await getFirmsByCity(pro.city);
  const relatedFirms = cityFirms
    .filter((f) => f.slug !== pro.slug)
    .slice(0, 5);

  // Team members can occasionally be missing a name in the source data; drop those.
  const team = (pro.team || []).filter((m) => m && typeof m.name === 'string' && m.name.trim());

  const serviceHref = (slug) =>
    cityServices.has(slug) ? `/city/${pro.city}/${slug}` : `/service/${slug}`;

  const pageUrl = absoluteUrl(`/professional/${pro.slug}`);
  const website = pro.website !== 'https://example.com' ? httpUrl(pro.website) : null;
  const linkedin = httpUrl(pro.linkedin);
  const sameAs = [website, linkedin].filter(Boolean);
  const industries = industryChips(pro.industries, allIndustries);
  const updated = pro.updatedAt ? new Date(pro.updatedAt) : null;
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: pro.cityLabel, path: `/city/${pro.city}` },
    { name: pro.name, path: `/professional/${pro.slug}` },
  ];

  // One graph: the profile page (with when its listing data last changed),
  // its breadcrumbs, and the firm it describes. Every field is a stored value.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: `${pro.name}, ${pro.cityLabel}, ${pro.province}`,
        isPartOf: { '@id': WEBSITE_ID },
        publisher: { '@id': ORG_ID },
        inLanguage: 'en',
        about: { '@id': `${pageUrl}#firm` },
        mainEntity: { '@id': `${pageUrl}#firm` },
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
        ...(updated ? { dateModified: updated.toISOString() } : {}),
      },
      { ...breadcrumbList(crumbs), '@context': undefined, '@id': `${pageUrl}#breadcrumb` },
      {
        '@type': 'AccountingService',
        '@id': `${pageUrl}#firm`,
        name: pro.name,
        ...(pro.longDescription || pro.description
          ? { description: pro.longDescription || pro.description }
          : {}),
        ...(pro.tagline ? { slogan: pro.tagline } : {}),
        ...(website ? { url: website } : {}),
        ...(sameAs.length ? { sameAs } : {}),
        mainEntityOfPage: { '@id': `${pageUrl}#webpage` },
        ...(pro.logoUrl ? { logo: pro.logoUrl, image: pro.logoUrl } : {}),
        ...(pro.email ? { email: pro.email } : {}),
        ...(pro.phone ? { telephone: pro.phone } : {}),
        ...(pro.yearFounded ? { foundingDate: String(pro.yearFounded) } : {}),
        ...(pro.languages?.length ? { knowsLanguage: pro.languages } : {}),
        ...(serviceLabels.length ? { knowsAbout: serviceLabels.map((s) => s.label) } : {}),
        ...(pro.certifications?.length
          ? {
              hasCredential: pro.certifications.map((c) => ({
                '@type': 'EducationalOccupationalCredential',
                name: c,
              })),
            }
          : {}),
        address: {
          '@type': 'PostalAddress',
          addressLocality: pro.cityLabel,
          addressRegion: pro.province,
          addressCountry: pro.country,
        },
        areaServed: pro.serviceArea
          ? pro.serviceArea
          : {
              '@type': 'City',
              name: pro.cityLabel,
              containedInPlace: { '@type': 'AdministrativeArea', name: pro.province },
            },
        ...(team.length
          ? { employee: team.map((m) => ({ '@type': 'Person', name: m.name, jobTitle: m.title || undefined })) }
          : {}),
        ...(serviceLabels.length
          ? {
              hasOfferCatalog: {
                '@type': 'OfferCatalog',
                name: `${pro.name} Services`,
                itemListElement: serviceLabels.map((s) => ({
                  '@type': 'Offer',
                  itemOffered: { '@type': 'Service', name: s.label },
                })),
              },
            }
          : {}),
      },
    ],
  };

  const Stat = ({ label, value }) => (
    <div className="text-center md:text-left">
      <p className="font-display text-2xl text-brand-900">{value}</p>
      <p className="text-brand-500 text-xs uppercase tracking-wider">{label}</p>
    </div>
  );

  return (
    <>
      <JsonLd data={jsonLd} />
      <FirmProfileViewTracker
        name={pro.name}
        slug={pro.slug}
        city={pro.cityLabel}
        services={serviceLabels.map((s) => s.slug)}
      />
      <Navbar />

      {/* Hero */}
      <section className="hero-gradient text-white py-14 md:py-20">
        <div className="max-w-6xl mx-auto px-6">
          <nav aria-label="Breadcrumb" className="text-warm-300 font-body text-sm uppercase tracking-wider mb-3">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            {' / '}
            <Link href={`/city/${pro.city}`} className="hover:text-white transition-colors">{pro.cityLabel}</Link>
            {' / '}
            <span className="text-white/60">{pro.name}</span>
          </nav>
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div className="max-w-3xl">
              {ownLogo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={ownLogo} alt={`${pro.name} logo`} className="w-20 h-20 object-contain bg-white rounded-lg p-2 mb-4" />
              )}
              <h1 className="font-display text-3xl md:text-5xl mb-3">{pro.name}</h1>
              {pro.tagline && (
                <p className="text-warm-200 font-body text-lg md:text-xl mb-3">{pro.tagline}</p>
              )}
              <p className="text-white/70 font-body">
                {pro.contact ? `${pro.contact}${pro.title ? ` · ${pro.title}` : ''} · ` : ''}{pro.cityLabel}, {pro.province}, {pro.country}
              </p>
              {(pro.certifications?.length > 0 || pro.freeConsultation) && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {pro.certifications.map((c) => (
                    <span key={c} className="bg-white/10 border border-white/20 text-white text-xs font-medium px-3 py-1 rounded-full">{c}</span>
                  ))}
                  {pro.freeConsultation && (
                    <span className="bg-warm-500 text-white text-xs font-medium px-3 py-1 rounded-full">Free consultation</span>
                  )}
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {pro.featured && (
                <span className="bg-warm-500 text-white text-sm font-medium px-4 py-2 rounded-full">
                  Featured Professional
                </span>
              )}
              {pro.claimed && (
                <span
                  className="bg-white/10 border border-white/30 text-white text-sm font-medium px-4 py-2 rounded-full"
                  title="The firm manages this listing"
                >
                  Claimed
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Stats bar */}
      {(pro.yearFounded || pro.teamSize || pro.serviceArea) && (
        <section className="bg-white border-b border-brand-100">
          <div className="max-w-6xl mx-auto px-6 py-6 flex flex-wrap gap-10 items-center justify-center md:justify-start">
            {pro.yearFounded && <Stat label="Founded" value={pro.yearFounded} />}
            {pro.teamSize && <Stat label="Team" value={`${pro.teamSize}+`} />}
            {serviceLabels.length > 0 && <Stat label="Services" value={serviceLabels.length} />}
            {pro.serviceArea && (
              <div className="text-center md:text-left">
                <p className="font-display text-base text-brand-900">{pro.serviceArea}</p>
                <p className="text-brand-500 text-xs uppercase tracking-wider">Service area</p>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="py-12 md:py-16">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid md:grid-cols-3 gap-8">
            {/* Main content */}
            <div className="md:col-span-2 space-y-8">
              <div className="bg-white rounded-xl p-8 border border-brand-100">
                <h2 className="font-display text-2xl text-brand-950 mb-4">About {pro.name}</h2>
                <div className="space-y-4">
                  {aboutParas.map((para, i) => (
                    <p
                      key={i}
                      // A firm's own line breaks are kept.
                      className={`text-brand-800 font-body leading-relaxed text-base${pro.claimed ? ' whitespace-pre-line' : ''}`}
                    >
                      {para}
                    </p>
                  ))}
                </div>

                <h3 className="font-display text-xl text-brand-950 mt-8 mb-4">Services</h3>
                <div className="flex flex-wrap gap-2">
                  {serviceLabels.map((s) => (
                    <Link
                      key={s.slug}
                      href={serviceHref(s.slug)}
                      className="text-sm bg-brand-50 text-brand-700 px-4 py-2 rounded-full border border-brand-100 hover:border-brand-300 transition-colors"
                    >
                      {s.label}
                    </Link>
                  ))}
                </div>

                {industries.length > 0 && (
                  <>
                    <h3 className="font-display text-xl text-brand-950 mt-8 mb-4">Industries Served</h3>
                    <div className="flex flex-wrap gap-2">
                      {industries.map(({ label, href }) =>
                        href ? (
                          <Link
                            key={label}
                            href={href}
                            className="text-sm bg-warm-50 text-warm-700 px-4 py-2 rounded-full border border-warm-100 hover:border-warm-300 transition-colors"
                          >
                            {label}
                          </Link>
                        ) : (
                          <span
                            key={label}
                            className="text-sm bg-warm-50 text-warm-700 px-4 py-2 rounded-full border border-warm-100"
                          >
                            {label}
                          </span>
                        )
                      )}
                    </div>
                  </>
                )}

                {pro.minEngagement && (
                  <>
                    <h3 className="font-display text-xl text-brand-950 mt-8 mb-3">Pricing</h3>
                    <p className="text-brand-800 font-body leading-relaxed">{pro.minEngagement}</p>
                  </>
                )}
              </div>

              {team.length > 0 && (
                <div className="bg-white rounded-xl p-8 border border-brand-100">
                  <h2 className="font-display text-2xl text-brand-950 mb-6">Team &amp; Leadership</h2>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {team.map((m) => (
                      <div key={m.name} className="flex items-start gap-3 p-4 rounded-lg bg-brand-50/60 border border-brand-100">
                        <div className="w-11 h-11 rounded-full bg-brand-200 text-brand-800 flex items-center justify-center font-display text-lg shrink-0">
                          {m.name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('')}
                        </div>
                        <div>
                          <p className="font-medium text-brand-950">{m.name}</p>
                          <p className="text-brand-600 text-sm">
                            {m.title}{m.credentials ? ` · ${m.credentials}` : ''}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              <div className="bg-white rounded-xl p-6 border border-brand-100">
                <h3 className="font-display text-lg text-brand-950 mb-4">Get in Touch</h3>
                <div className="space-y-3">
                  {website && (
                    <ContactLink
                      href={website}
                      type="website"
                      firmName={pro.name}
                      outbound
                      outboundLocation="profile_page"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full text-center bg-brand-600 hover:bg-brand-700 text-white font-medium px-6 py-3 rounded-lg transition-colors text-sm"
                    >
                      Visit Website
                    </ContactLink>
                  )}
                  {pro.phone && (
                    <ContactLink
                      href={`tel:${String(pro.phone).replace(/[^+\d]/g, '')}`}
                      type="phone"
                      firmName={pro.name}
                      className="block w-full text-center bg-brand-50 hover:bg-brand-100 text-brand-800 font-medium px-6 py-3 rounded-lg transition-colors text-sm border border-brand-100"
                    >
                      {pro.phone}
                    </ContactLink>
                  )}
                  {pro.email && (
                    <ContactLink
                      href={`mailto:${pro.email}`}
                      type="email"
                      firmName={pro.name}
                      className="block w-full text-center bg-warm-600 hover:bg-warm-700 text-white font-medium px-6 py-3 rounded-lg transition-colors text-sm"
                    >
                      Email
                    </ContactLink>
                  )}
                  {linkedin && (
                    <ContactLink
                      href={linkedin}
                      type="linkedin"
                      firmName={pro.name}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full text-center bg-midnight-700 hover:bg-midnight-800 text-white font-medium px-6 py-3 rounded-lg transition-colors text-sm"
                    >
                      LinkedIn Profile
                    </ContactLink>
                  )}
                  <FirmInquiryForm
                    firmName={pro.name}
                    firmSlug={pro.slug}
                    firmEmail={pro.email || null}
                    firmCity={pro.cityLabel}
                  />
                </div>
              </div>

              {(pro.certifications?.length > 0 || pro.languages?.length > 0 || pro.serviceArea) && (
                <div className="bg-white rounded-xl p-6 border border-brand-100 text-sm">
                  <h3 className="font-display text-lg text-brand-950 mb-3">At a Glance</h3>
                  {pro.certifications?.length > 0 && (
                    <p className="text-brand-700 mb-1"><span className="text-brand-500">Credentials:</span> {pro.certifications.join(', ')}</p>
                  )}
                  {pro.languages?.length > 0 && (
                    <p className="text-brand-700 mb-1"><span className="text-brand-500">Languages:</span> {pro.languages.join(', ')}</p>
                  )}
                  {pro.serviceArea && (
                    <p className="text-brand-700"><span className="text-brand-500">Serves:</span> {pro.serviceArea}</p>
                  )}
                </div>
              )}

              <div className="bg-warm-50 rounded-xl p-6 border border-warm-100">
                <h3 className="font-display text-lg text-brand-950 mb-2">Location</h3>
                <p className="text-brand-700 font-body text-sm">{pro.cityLabel}, {pro.province}</p>
                <p className="text-brand-500 font-body text-sm">{pro.country}</p>
                <Link
                  href={`/city/${pro.city}`}
                  className="text-brand-600 hover:text-brand-700 font-medium text-sm mt-3 inline-block"
                >
                  All firms in {pro.cityLabel} →
                </Link>
              </div>

              {!pro.claimed && claimsEnabled() && (
                <div className="bg-white rounded-xl p-6 border border-brand-100">
                  <h3 className="font-display text-lg text-brand-950 mb-2">Is this your firm?</h3>
                  <p className="text-brand-700 font-body text-sm mb-4">
                    Claim this listing for free to update it and see the client requests sent to you.
                  </p>
                  <Link
                    href={`/claim/${pro.slug}`}
                    className="block w-full text-center bg-brand-50 hover:bg-brand-100 text-brand-800 font-medium px-6 py-3 rounded-lg transition-colors text-sm border border-brand-100"
                  >
                    Claim this listing
                  </Link>
                </div>
              )}

              <p className="text-xs text-brand-500 font-body leading-relaxed px-1">
                {pro.claimed
                  ? 'This listing is managed by the firm. Its details are the firm\u2019s own statements and are not verified by FindFinancePros.'
                  : 'Listing details come from public sources or from the firm, and are not verified by FindFinancePros.'}{' '}
                See our <Link href="/disclaimer" className="underline hover:text-brand-700">Disclaimer</Link>.{' '}
                {pro.claimed ? 'To report a problem with this listing,' : 'Is this your firm?'}{' '}
                <Link href="/corrections" className="underline hover:text-brand-700">
                  {pro.claimed ? 'contact us' : 'Request a correction or removal'}
                </Link>
                .
                {updated && (
                  <>
                    {' '}Listing last updated{' '}
                    <time dateTime={updated.toISOString().slice(0, 10)}>
                      {updated.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })}
                    </time>
                    .
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Internal linking: related firms in the same city */}
          {relatedFirms.length > 0 && (
            <div className="mt-12 pt-8 border-t border-brand-100">
              <h2 className="font-display text-2xl text-brand-950 mb-6">Other firms in {pro.cityLabel}</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {relatedFirms.map((f) => (
                  <Link
                    key={f.slug}
                    href={`/professional/${f.slug}`}
                    className="block bg-white rounded-xl p-5 border border-brand-100 hover:border-brand-300 transition-colors"
                  >
                    <p className="font-display text-lg text-brand-950">{f.name}</p>
                    {f.tagline && <p className="text-brand-600 text-sm mt-1 line-clamp-2">{f.tagline}</p>}
                    <p className="text-brand-400 text-xs mt-2 uppercase tracking-wider">{f.cityLabel}, {f.province}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </>
  );
}
