import {
  getFirmFacets,
  getAllCities,
  getAllServices,
  getAllIndustries,
  getAllBlogPosts,
  getCityServiceCombinations,
} from '@/lib/data';
import {
  isComboIndexable,
  isFirmIndexable,
  isCategoryIndexable,
  isCityIndexable,
  latestUpdate,
} from '@/lib/seo';

export const revalidate = 3600;

// A single urlset is fine: the sitemap protocol allows 50,000 URLs per file
// and this lists about 2,200. Split with generateSitemaps() past ~40,000.
//
// lastModified comes from the data: a firm's own updated_at, and for a
// category page the newest updated_at among its firms. Stamping every URL with
// the build time (as before) told Google that all pages changed every hour,
// which teaches it to ignore the field.

export default async function sitemap() {
  const baseUrl = 'https://www.findfinancepros.com';

  const [facets, cities, services, industries, posts, { combos }] = await Promise.all([
    getFirmFacets(),
    getAllCities(),
    getAllServices(),
    getAllIndustries(),
    getAllBlogPosts(),
    getCityServiceCombinations(),
  ]);

  const byCity = new Map();
  const byService = new Map();
  const byIndustry = new Map();
  const byCombo = new Map();
  const push = (map, key, f) => {
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(f);
  };
  for (const f of facets) {
    push(byCity, f.city, f);
    for (const s of f.services) {
      push(byService, s, f);
      push(byCombo, `${f.city}|${s}`, f);
    }
    for (const i of f.industries) push(byIndustry, i, f);
  }

  const siteUpdated = latestUpdate(facets);
  const postDates = posts.map((p) => (p.date ? new Date(p.updated || p.date) : null)).filter((d) => d && !isNaN(d));
  const blogUpdated = postDates.length ? new Date(Math.max(...postDates)) : siteUpdated;

  // /search is deliberately absent: it's noindexed (unbounded ?q= URL space).
  const staticPages = [
    { url: baseUrl, lastModified: siteUpdated, changeFrequency: 'weekly', priority: 1 },
    { url: `${baseUrl}/services`, lastModified: siteUpdated, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/cities`, lastModified: siteUpdated, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/industries`, lastModified: siteUpdated, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/firms`, lastModified: siteUpdated, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${baseUrl}/blog`, lastModified: blogUpdated, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${baseUrl}/get-matched`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/submit`, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${baseUrl}/about`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${baseUrl}/contact`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/privacy`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${baseUrl}/terms`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${baseUrl}/disclaimer`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${baseUrl}/corrections`, changeFrequency: 'yearly', priority: 0.2 },
  ];

  const blogPages = posts.map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    ...(!isNaN(new Date(post.updated || post.date)) ? { lastModified: new Date(post.updated || post.date) } : {}),
    changeFrequency: 'monthly',
    priority: 0.6,
  }));

  // City pages with fewer than five firms, and service and industry pages
  // with fewer than three, are noindexed on the page
  // itself; a noindexed URL in the sitemap is a contradictory signal.
  const cityPages = cities
    .filter((c) => isCityIndexable((byCity.get(c.slug) || []).length))
    .map((city) => ({
      url: `${baseUrl}/city/${city.slug}`,
      lastModified: latestUpdate(byCity.get(city.slug)),
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

  const servicePages = services
    .filter((s) => isCategoryIndexable((byService.get(s.slug) || []).length))
    .map((service) => ({
      url: `${baseUrl}/service/${service.slug}`,
      lastModified: latestUpdate(byService.get(service.slug)),
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

  const industryPages = industries
    .filter((i) => isCategoryIndexable((byIndustry.get(i.slug) || []).length))
    .map((industry) => ({
      url: `${baseUrl}/industry/${industry.slug}`,
      lastModified: latestUpdate(byIndustry.get(industry.slug)),
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

  // Only advertise profiles we actually ask Google to index.
  const professionalPages = facets.filter(isFirmIndexable).map((pro) => ({
    url: `${baseUrl}/professional/${pro.slug}`,
    ...(pro.updatedAt ? { lastModified: new Date(pro.updatedAt) } : {}),
    changeFrequency: 'monthly',
    priority: 0.6,
  }));

  // Combos that repeat their city's list are already left out of `combos`.
  // Only emit combos whose city and service are registered categories:
  // otherwise the resulting /city/[city]/[service] page 404s.
  const citySlugs = new Set(cities.map((c) => c.slug));
  const serviceSlugs = new Set(services.map((s) => s.slug));
  const cityServicePages = combos
    .filter((c) => citySlugs.has(c.citySlug) && serviceSlugs.has(c.serviceSlug))
    .filter((c) => isComboIndexable(c.count))
    .map((c) => ({
      url: `${baseUrl}/city/${c.citySlug}/${c.serviceSlug}`,
      lastModified: latestUpdate(byCombo.get(`${c.citySlug}|${c.serviceSlug}`)),
      changeFrequency: 'weekly',
      priority: 0.7,
    }));

  // Paginated listing pages (/service/x/page/2 …) are left out on purpose:
  // they exist so crawlers can follow links to every firm, and are reached
  // from page 1.
  return [...staticPages, ...cityPages, ...servicePages, ...industryPages, ...cityServicePages, ...professionalPages, ...blogPages];
}
