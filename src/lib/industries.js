// Industry tags on firms come from many sources, and about 60 of them have no
// industry page. Linking them produced 206 broken links on 153 firm profiles.
// Exact synonyms of a page we have point to that page; the rest show as text.
const SYNONYMS = {
  medical: 'healthcare',
  'medical-services': 'healthcare',
  agribusiness: 'agriculture',
  agricultural: 'agriculture',
  startup: 'startups',
};

const LABELS = {
  'non-profit': 'Nonprofits',
  nonprofit: 'Nonprofits',
  nonprofits: 'Nonprofits',
  'not-for-profit': 'Nonprofits',
  'nonprofit-organizations': 'Nonprofits',
  restaurant: 'Restaurants',
  'oil-gas': 'Oil and gas',
  'oil-and-gas': 'Oil and gas',
  dental: 'Dentistry',
  legal: 'Law firms',
  startups: 'Startups',
};

/**
 * Industries to show on a firm profile: { label, href } where href is null
 * when we have no page for that industry. Repeats after merging are dropped.
 */
export function industryChips(slugs, industries) {
  const bySlug = new Map((industries || []).map((i) => [i.slug, i.label]));
  const out = new Map();
  for (const raw of slugs || []) {
    const slug = bySlug.has(raw) ? raw : SYNONYMS[raw] || raw;
    const text = slug.replace(/-/g, ' ');
    const label = bySlug.get(slug) || LABELS[slug] || text.charAt(0).toUpperCase() + text.slice(1);
    if (!out.has(label)) out.set(label, { label, href: bySlug.has(slug) ? `/industry/${slug}` : null });
  }
  return [...out.values()];
}

/** A stored web address as a full link, or null if it can't be one. */
export function httpUrl(value) {
  const v = String(value || '').trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v;
  return /^[\w-]+(\.[\w-]+)+(\/|$)/.test(v) ? `https://${v}` : null;
}
