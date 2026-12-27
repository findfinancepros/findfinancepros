import { cache } from 'react';
import { supabase } from './supabase';
import { isComboMerged } from './seo';
import { repoPosts, repoPost } from '@/content/posts';

// -- Shape transformers -------------------------------------------------------
// DB uses snake_case; components expect the original camelCase shape.

function rowToFirm(row, serviceMap = null) {
  if (!row) return null;
  const services = row.services || [];
  const serviceLabels = serviceMap
    ? services.map((slug) => serviceMap.get(slug)).filter(Boolean)
    : [];
  return {
    slug: row.slug,
    name: row.name,
    contact: row.contact,
    title: row.title,
    city: row.city,
    cityLabel: row.city_label,
    province: row.province,
    country: row.country,
    services,
    industries: row.industries || [],
    description: row.description,
    website: row.website,
    linkedin: row.linkedin,
    email: row.email,
    phone: row.phone,
    featured: row.plan === 'featured' || row.priority_score >= 100,
    plan: row.plan,
    priorityScore: row.priority_score,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    serviceLabels,
    // Enriched fields (populated by the website-scraping pipeline).
    longDescription: row.long_description || null,
    tagline: row.tagline || null,
    logoUrl: row.logo_url || null,
    teamSize: row.team_size || null,
    yearFounded: row.year_founded || null,
    certifications: row.certifications || [],
    languages: row.languages || [],
    serviceArea: row.service_area || null,
    minEngagement: row.min_engagement || null,
    freeConsultation: row.free_consultation === true,
    acceptsNewClients: row.accepts_new_clients !== false,
    team: Array.isArray(row.team) ? row.team : [],
    verifiedWebsite: row.verified_website === true,
    claimed: row.claimed === true,
  };
}

function rowToPost(row) {
  if (!row) return null;
  return {
    slug: row.slug,
    title: row.title,
    metaDescription: row.meta_description,
    author: row.author,
    authorTitle: row.author_title,
    date: row.date,
    readTime: row.read_time,
    category: row.category,
    tags: row.tags || [],
    content: row.content,
    relatedServices: row.related_services || [],
    relatedCities: row.related_cities || [],
    relatedIndustries: row.related_industries || [],
    seoTitle: row.seo_title || null,
    updated: row.updated || null,
  };
}

async function buildServiceMap() {
  const svcs = await getAllServices();
  return new Map(svcs.map((s) => [s.slug, { slug: s.slug, label: s.label }]));
}

async function enrichFirms(rows) {
  const map = await buildServiceMap();
  return rows.map((r) => rowToFirm(r, map));
}

// -- Firms --------------------------------------------------------------------

// Supabase caps every request at 1000 rows (max_rows setting). To get the full
// set we page through with .range() and stop when a page returns fewer than
// PAGE_SIZE rows.
const PAGE_SIZE = 1000;

async function fetchAllPages(applyFilters) {
  const all = [];
  let from = 0;
  while (true) {
    const to = from + PAGE_SIZE - 1;
    const query = applyFilters(supabase.from('firms').select('*')).range(from, to);
    const { data, error } = await query;
    if (error) throw error;
    const rows = data || [];
    all.push(...rows);
    if (rows.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }
  return all;
}

export async function getAllFirms() {
  const rows = await fetchAllPages((q) =>
    q.eq('status', 'active')
      .order('priority_score', { ascending: false })
      .order('name', { ascending: true })
  );
  return enrichFirms(rows);
}

// Lightweight per-firm columns for counts, page introductions and the
// sitemap. Selecting '*' for every firm returns several MB per request (over
// Next's 2MB data-cache limit); these columns are a fraction of that.
// Wrapped in React cache() so one render reads them once.
const FACET_COLUMNS =
  'slug, city, province, country, services, industries, updated_at, long_description, free_consultation';

export const getFirmFacets = cache(async () => {
  const rows = [];
  let from = 0;
  while (true) {
    const { data, error } = await supabase
      .from('firms')
      .select(FACET_COLUMNS)
      .eq('status', 'active')
      .order('slug', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    const batch = data || [];
    rows.push(...batch);
    if (batch.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }
  return rows.map((r) => ({
    slug: r.slug,
    city: r.city,
    province: r.province,
    country: r.country,
    services: r.services || [],
    industries: r.industries || [],
    updatedAt: r.updated_at,
    longDescription: r.long_description || null,
    freeConsultation: r.free_consultation === true,
  }));
});

// One page of a firm listing, in the same order the full listings used
// (featured/priority first, then name). `slug` breaks ties so page boundaries
// are stable. Returns { firms, total }.
export async function getFirmsPage({ service, industry, page = 1, pageSize = 24 }) {
  const from = (page - 1) * pageSize;
  let q = supabase.from('firms').select('*', { count: 'exact' }).eq('status', 'active');
  if (service) q = q.contains('services', [service]);
  if (industry) q = q.contains('industries', [industry]);
  const { data, error, count } = await q
    .order('priority_score', { ascending: false })
    .order('name', { ascending: true })
    .order('slug', { ascending: true })
    .range(from, from + pageSize - 1);
  // The database refuses a page that starts past the last firm (PGRST103),
  // which happens to old addresses when a listing gets shorter. The views turn
  // a page above the last one into "not found".
  if (error?.code === 'PGRST103' && page > 1) return { firms: [], total: 0 };
  if (error) throw error;
  return { firms: await enrichFirms(data || []), total: count || 0 };
}

function listedLanguages(languages) {
  const unique = [...new Set(languages || [])];
  return unique.some((l) => l !== 'English') ? unique.slice(0, 4) : [];
}

// Only the fields a listing card needs. Client components receive their props
// serialized into the page, so passing whole firm records (long descriptions,
// team lists) bloats every listing page.
export function toCard(pro) {
  return {
    slug: pro.slug,
    name: pro.name,
    contact: pro.contact,
    title: pro.title,
    cityLabel: pro.cityLabel,
    province: pro.province,
    country: pro.country,
    description: pro.description,
    serviceLabels: pro.serviceLabels,
    freeConsultation: pro.freeConsultation,
    // Shown only when a firm lists something besides English.
    languages: listedLanguages(pro.languages),
    featured: pro.featured,
    createdAt: pro.createdAt,
  };
}

export async function getFirmBySlug(slug) {
  const { data, error } = await supabase
    .from('firms')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'active')
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const map = await buildServiceMap();
  return rowToFirm(data, map);
}

export async function getFirmsByCity(citySlug) {
  const { data, error } = await supabase
    .from('firms')
    .select('*')
    .eq('status', 'active')
    .eq('city', citySlug)
    .order('priority_score', { ascending: false })
    .order('name', { ascending: true });
  if (error) throw error;
  return enrichFirms(data || []);
}

export async function getFirmsByService(serviceSlug) {
  const rows = await fetchAllPages((q) =>
    q.eq('status', 'active')
      .contains('services', [serviceSlug])
      .order('priority_score', { ascending: false })
      .order('name', { ascending: true })
  );
  return enrichFirms(rows);
}

export async function getFirmsByCityAndService(citySlug, serviceSlug) {
  const { data, error } = await supabase
    .from('firms')
    .select('*')
    .eq('status', 'active')
    .eq('city', citySlug)
    .contains('services', [serviceSlug])
    .order('priority_score', { ascending: false })
    .order('name', { ascending: true });
  if (error) throw error;
  return enrichFirms(data || []);
}

// Returns { combos: Array<{citySlug, serviceSlug, count}>,
//           byCity: Map<citySlug, Set<serviceSlug>>,
//           byService: Map<serviceSlug, Set<citySlug>>,
//           merged: Set<`${citySlug}|${serviceSlug}`> }
// Only includes combinations with at least one active firm. A combination that
// repeats its city's list (see isComboMerged) is left out of combos, byCity and
// byService, so nothing links to it, and is named in `merged`.
export async function getCityServiceCombinations() {
  // Page through to avoid the 1000-row cap.
  const rows = [];
  let from = 0;
  while (true) {
    const to = from + PAGE_SIZE - 1;
    const { data, error } = await supabase
      .from('firms')
      .select('city, services')
      .eq('status', 'active')
      .range(from, to);
    if (error) throw error;
    const batch = data || [];
    rows.push(...batch);
    if (batch.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  const counts = new Map(); // `${city}|${service}` -> count
  const cityCounts = new Map();
  const byCity = new Map();
  const byService = new Map();

  for (const row of rows) {
    const city = row.city;
    const services = row.services || [];
    if (city) cityCounts.set(city, (cityCounts.get(city) || 0) + 1);
    if (!city || services.length === 0) continue;
    for (const service of services) {
      const key = `${city}|${service}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  }

  const merged = new Set();
  for (const [key, count] of counts) {
    const [city, service] = key.split('|');
    if (isComboMerged(count, cityCounts.get(city) || 0)) {
      merged.add(key);
      counts.delete(key);
      continue;
    }
    if (!byCity.has(city)) byCity.set(city, new Set());
    byCity.get(city).add(service);
    if (!byService.has(service)) byService.set(service, new Set());
    byService.get(service).add(city);
  }

  const combos = Array.from(counts.entries()).map(([key, count]) => {
    const [citySlug, serviceSlug] = key.split('|');
    return { citySlug, serviceSlug, count };
  });

  return { combos, byCity, byService, merged };
}

export async function getFirmsByIndustry(industrySlug) {
  const rows = await fetchAllPages((q) =>
    q.eq('status', 'active')
      .contains('industries', [industrySlug])
      .order('priority_score', { ascending: false })
      .order('name', { ascending: true })
  );
  return enrichFirms(rows);
}

export async function getFeaturedFirms() {
  const { data, error } = await supabase
    .from('firms')
    .select('*')
    .eq('status', 'active')
    .eq('plan', 'featured')
    .order('priority_score', { ascending: false })
    .order('name', { ascending: true });
  if (error) throw error;
  return enrichFirms(data || []);
}

export async function searchFirms(query) {
  const q = (query || '').trim();
  if (!q) return [];
  const esc = q.replace(/[%_,]/g, (m) => `\\${m}`);
  const pattern = `%${esc}%`;
  const { data, error } = await supabase
    .from('firms')
    .select('*')
    .eq('status', 'active')
    .or(
      `name.ilike.${pattern},city_label.ilike.${pattern},description.ilike.${pattern}`
    )
    .order('priority_score', { ascending: false })
    .order('name', { ascending: true })
    .limit(50);
  if (error) throw error;
  return enrichFirms(data || []);
}

// -- Cities / Services / Industries ------------------------------------------

export async function getAllCities() {
  const { data, error } = await supabase
    .from('cities')
    .select('*')
    .order('label', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function getCityBySlug(slug) {
  const { data, error } = await supabase
    .from('cities')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();
  if (error) throw error;
  return data || null;
}

export async function getAllServices() {
  const { data, error } = await supabase
    .from('services')
    .select('*')
    .order('label', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function getServiceBySlug(slug) {
  const { data, error } = await supabase
    .from('services')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();
  if (error) throw error;
  return data || null;
}

export async function getAllIndustries() {
  const { data, error } = await supabase
    .from('industries')
    .select('*')
    .order('label', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function getIndustryBySlug(slug) {
  const { data, error } = await supabase
    .from('industries')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();
  if (error) throw error;
  return data || null;
}

// -- Blog ---------------------------------------------------------------------
// Posts live in the blog_posts table. A post with the same slug in
// src/content/posts replaces the stored one, so an edit is reviewed like any
// other change and undone by reverting it; new guides live only there.

export const blogCategories = {
  guides: { label: 'Guides', description: 'In-depth guides for business owners' },
  insights: { label: 'Insights', description: 'Industry insights and analysis' },
  comparisons: { label: 'Comparisons', description: 'Compare options and approaches' },
};

export async function getAllBlogPosts() {
  const { data, error } = await supabase
    .from('blog_posts')
    .select('*')
    .order('date', { ascending: false });
  if (error) throw error;
  const repo = repoPosts();
  const inRepo = new Set(repo.map((p) => p.slug));
  return [...repo, ...(data || []).filter((p) => !inRepo.has(p.slug))]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .map(rowToPost);
}

export async function getBlogPostBySlug(slug) {
  const fromRepo = repoPost(slug);
  if (fromRepo) return rowToPost(fromRepo);
  const { data, error } = await supabase
    .from('blog_posts')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();
  if (error) throw error;
  return data ? rowToPost(data) : null;
}

// -- Leads --------------------------------------------------------------------

export async function submitLead(leadData) {
  const payload = {
    name: leadData.name || null,
    email: leadData.email,
    phone: leadData.phone || null,
    company: leadData.company || null,
    message: leadData.message || null,
    firm_id: leadData.firmId || null,
    city: leadData.city || null,
    services_needed: leadData.servicesNeeded || [],
  };
  const { error } = await supabase.from('leads').insert(payload);
  if (error) throw error;
  return { ok: true };
}
