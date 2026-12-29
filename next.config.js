/** @type {import('next').NextConfig} */

// Service tags merged into another service (see
// supabase/migrations/0003_service_tag_cleanup.sql). Old URLs redirect
// permanently so links and search results don't land on a 404.
const MERGED_SERVICES = {
  'tax-services': 'tax-advisory',
  'business-advisory': 'advisory',
  payroll: 'bookkeeping',
};

// Firms marked inactive in the database (snapshot of 2026-12-22). Their
// profiles used to be live, and some are still linked from blog posts and
// known to Google, so they returned 404. Send visitors to the firm's city
// page instead. Regenerate this list when more firms are retired:
//   select slug, city from firms where status = 'inactive';
const RETIRED_FIRMS = require('./src/data/retired-firms.json');

// Duplicate city rows merged into one (Dec 22, 2026). Their firms now use
// the kept slug, so old city URLs redirect permanently to it.
const MERGED_CITIES = {
  'london-ca': 'london',
  'london-ontario': 'london',
  'burlington-on': 'burlington',
  'richmond-va': 'richmond',
};

// Duplicate firm pages merged into the firm's main page, at the firm's request.
const MERGED_FIRMS = {
  'us-fractional-cfo-miami': 'us-fractional-cfo-alliance',
};

const nextConfig = {
  async redirects() {
    const mergedServices = Object.entries(MERGED_SERVICES).flatMap(([from, to]) => [
      { source: `/service/${from}`, destination: `/service/${to}`, permanent: true },
      { source: `/city/:city/${from}`, destination: `/city/:city/${to}`, permanent: true },
    ]);
    const retiredFirms = Object.entries(RETIRED_FIRMS).map(([slug, city]) => ({
      source: `/professional/${slug}`,
      destination: `/city/${city}`,
      permanent: true,
    }));
    const mergedFirms = Object.entries(MERGED_FIRMS).map(([from, to]) => ({
      source: `/professional/${from}`,
      destination: `/professional/${to}`,
      permanent: true,
    }));
    const mergedCities = Object.entries(MERGED_CITIES).flatMap(([from, to]) => [
      { source: `/city/${from}`, destination: `/city/${to}`, permanent: true },
      { source: `/city/${from}/:service`, destination: `/city/${to}/:service`, permanent: true },
    ]);
    // Addresses people and crawlers try most often that never existed.
    const usualPages = [
      { source: '/about-us', destination: '/about', permanent: true },
      { source: '/contact-us', destination: '/contact', permanent: true },
    ];
    return [...usualPages, ...mergedServices, ...mergedCities, ...mergedFirms, ...retiredFirms];
  },
};

module.exports = nextConfig;
