/** @type {import('next').NextConfig} */

// Service tags merged into another service (see
// supabase/migrations/0003_service_tag_cleanup.sql). Old URLs redirect
// permanently so links and search results don't land on a 404.
const MERGED_SERVICES = {
  'tax-services': 'tax-advisory',
  'business-advisory': 'advisory',
  payroll: 'bookkeeping',
};

const nextConfig = {
  async redirects() {
    return Object.entries(MERGED_SERVICES).flatMap(([from, to]) => [
      { source: `/service/${from}`, destination: `/service/${to}`, permanent: true },
      { source: `/city/:city/${from}`, destination: `/city/:city/${to}`, permanent: true },
    ]);
  },
};

module.exports = nextConfig;
