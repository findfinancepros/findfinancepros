// Builds /llms.txt (see src/app/llms.txt/route.js).
import { isCategoryIndexable, latestUpdate } from './seo';
import { lowerLabel } from './intros';
import { SITE_URL } from './structuredData';
import { LEGAL } from './legal';

const MAX_CITIES = 40;

function countBy(facets, keysOf) {
  const counts = new Map();
  for (const f of facets) {
    for (const k of keysOf(f) || []) {
      if (k) counts.set(k, (counts.get(k) || 0) + 1);
    }
  }
  return counts;
}

const n = (x) => x.toLocaleString('en-US');
const firms = (x) => `${n(x)} firm${x === 1 ? '' : 's'}`;

export function buildLlmsTxt({ facets, cities, services, industries }) {
  const total = facets.length;
  const byCity = countBy(facets, (f) => [f.city]);
  const byService = countBy(facets, (f) => f.services);
  const byIndustry = countBy(facets, (f) => f.industries);
  const us = facets.filter((f) => f.country === 'United States').length;
  const ca = facets.filter((f) => f.country === 'Canada').length;
  const citiesWithFirms = cities.filter((c) => (byCity.get(c.slug) || 0) > 0);
  const updated = latestUpdate(facets);

  const serviceLines = services
    .map((s) => ({ s, count: byService.get(s.slug) || 0 }))
    .filter(({ count }) => isCategoryIndexable(count))
    .sort((a, b) => b.count - a.count || a.s.label.localeCompare(b.s.label))
    .map(({ s, count }) => `- [${s.label}](${SITE_URL}/service/${s.slug}): ${firms(count)} that list ${lowerLabel(s.label)}`);

  const cityLines = citiesWithFirms
    .map((c) => ({ c, count: byCity.get(c.slug) || 0 }))
    .filter(({ count }) => isCategoryIndexable(count))
    .sort((a, b) => b.count - a.count || a.c.label.localeCompare(b.c.label))
    .slice(0, MAX_CITIES)
    .map(({ c, count }) => `- [${c.label}, ${c.province}](${SITE_URL}/city/${c.slug}): ${firms(count)}`);

  const industryLines = industries
    .map((i) => ({ i, count: byIndustry.get(i.slug) || 0 }))
    .filter(({ count }) => isCategoryIndexable(count))
    .sort((a, b) => b.count - a.count || a.i.label.localeCompare(b.i.label))
    .map(({ i, count }) => `- [${i.label}](${SITE_URL}/industry/${i.slug}): ${firms(count)}`);

  const lines = [
    '# FindFinancePros',
    '',
    `> FindFinancePros is a directory of ${n(total)} accounting, tax, advisory and finance firms in ${n(citiesWithFirms.length)} cities across the United States (${n(us)} firms) and Canada (${n(ca)} firms). Each firm has a profile page with its services, the industries it serves, its location and how to contact it. Visitors can browse by city, service or industry, or ask to be matched with firms.`,
    '',
    `- Operated by ${LEGAL.legalEntity}, ${LEGAL.mailingAddress}. Contact: ${LEGAL.listingsEmail}.`,
    '- Listing details come from public sources, such as a firm\'s own website, or from the firm itself. FindFinancePros does not verify them. Firms that have claimed their listing manage their own details, and their profiles are marked "Claimed".',
    '- A "Featured" label or a firm\'s position in results is not a rating, ranking or recommendation. The directory has no reviews or star ratings.',
    ...(updated ? [`- Listing data last updated: ${updated.toISOString().slice(0, 10)}.`] : []),
    '- Firm profiles are at /professional/{firm-slug}. City pages list every firm in a city; service and industry pages list firms across both countries.',
    '',
    '## Services',
    '',
    ...serviceLines,
    '',
    '## Cities with the most firms',
    '',
    ...cityLines,
    '',
    `- [All cities](${SITE_URL}/cities): ${n(citiesWithFirms.length)} cities with at least one listed firm`,
    '',
    '## Industries served',
    '',
    ...industryLines,
    '',
    '## Find a firm',
    '',
    `- [All firms](${SITE_URL}/firms): the full directory, ${n(total)} firms`,
    `- [Get matched](${SITE_URL}/get-matched): describe what you need and FindFinancePros puts you in touch with listed firms`,
    `- [Search](${SITE_URL}/search?q=tax): search firms by name, city or description`,
    '',
    '## Policies',
    '',
    `- [Disclaimer](${SITE_URL}/disclaimer): what listings are and are not`,
    `- [Corrections and removals](${SITE_URL}/corrections): how a firm can fix or remove its listing`,
    `- [Privacy policy](${SITE_URL}/privacy)`,
    `- [Terms of use](${SITE_URL}/terms)`,
    '',
    '## Optional',
    '',
    `- [Blog](${SITE_URL}/blog): articles on hiring and pricing fractional CFO, FP&A and accounting help`,
    `- [Sitemap](${SITE_URL}/sitemap.xml): every indexable page`,
    '',
  ];
  return lines.join('\n');
}

