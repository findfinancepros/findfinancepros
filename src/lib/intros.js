// Short introductions for city, service and industry pages, written only from
// listing data (firm counts, services, industries, locations). Every sentence
// states a count we can compute; nothing describes or ranks individual firms.
//
// Why: Google left ~700 of these pages "crawled, not indexed", largely because
// each category page was the same template with a different name swapped in.
// A few data-driven sentences make each page say something specific about the
// place or service it covers.

/** "Fractional CFO" -> "fractional CFO", "FP&A Consulting" -> "FP&A consulting". */
export function lowerLabel(label) {
  return String(label || '')
    .split(' ')
    .map((w) => ((w.match(/[A-Z]/g) || []).length >= 2 ? w : w.toLowerCase()))
    .join(' ')
    .replace(/\bpower BI\b/g, 'Power BI');
}

function firms(n) {
  return `${n.toLocaleString('en-US')} firm${n === 1 ? '' : 's'}`;
}

/** "a", "a and b", "a, b and c" */
function list(items) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** Count occurrences of keys produced by `keysOf` across firms, most common first. */
function rank(firmList, keysOf, exclude) {
  const counts = new Map();
  for (const f of firmList) {
    for (const k of keysOf(f) || []) {
      if (!k || k === exclude) continue;
      counts.set(k, (counts.get(k) || 0) + 1);
    }
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
}

/** "tax advisory (12 firms), bookkeeping (9) and controller services (4)" */
function rankedPhrase(ranked, labelOf, limit = 3, withCounts = true) {
  const top = ranked.filter(([k]) => labelOf(k)).slice(0, limit);
  if (!top.length) return '';
  if (!withCounts) return list(top.map(([k]) => labelOf(k)));
  return list(top.map(([k, n], i) => `${labelOf(k)} (${i === 0 ? firms(n) : n})`));
}

function labeller(rows, lower = true) {
  const map = new Map((rows || []).map((r) => [r.slug, r.label]));
  return (slug) => {
    const label = map.get(slug);
    if (!label) return null;
    return lower ? lowerLabel(label) : label;
  };
}

/**
 * @param city       { slug, label, province, country }
 * @param facets     all active firm facets (from getFirmFacets)
 * @param services   service rows { slug, label }
 * @param industries industry rows { slug, label }
 * @returns string[] paragraphs (empty when the city has no firms)
 */
export function cityIntro(city, facets, services, industries) {
  const here = facets.filter((f) => f.city === city.slug);
  const n = here.length;
  if (!n) return [];

  const place = `${city.label}, ${city.province}`;
  const sentences = [
    `FindFinancePros lists ${firms(n)} in ${place}.`,
  ];

  const svc = rankedPhrase(rank(here, (f) => f.services), labeller(services), 3, n > 1);
  if (svc) {
    sentences.push(
      n === 1
        ? `Its listed services include ${svc}.`
        : `The services they list most often are ${svc}.`
    );
  }

  const withIndustries = here.filter((f) => f.industries.length);
  const ind = rankedPhrase(rank(withIndustries, (f) => f.industries), labeller(industries), 2);
  if (ind && n > 1) {
    sentences.push(`Among the industries they serve, the most common are ${ind}.`);
  }

  const free = here.filter((f) => f.freeConsultation).length;
  if (free > 0 && n > 1) {
    sentences.push(`${free} of them say they offer a free first consultation.`);
  }

  return [sentences.join(' ')];
}

/**
 * @param service  { slug, label }
 * @param facets   all active firm facets
 * @param cities   city rows { slug, label, province, country }
 * @param services service rows (for "also offer")
 */
export function serviceIntro(service, facets, cities, services) {
  const offering = facets.filter((f) => f.services.includes(service.slug));
  return categoryIntro({
    label: lowerLabel(service.label),
    lead: (n, where) =>
      `${firms(n)} on FindFinancePros list ${lowerLabel(service.label)} among their services, ${where}.`,
    group: offering,
    cities,
    related: rank(offering, (f) => f.services, service.slug),
    relatedLabel: labeller(services),
    relatedSentence: (phrase) => `Many of these firms also offer ${phrase}.`,
  });
}

/**
 * @param industry   { slug, label }
 * @param facets     all active firm facets
 * @param cities     city rows
 * @param services   service rows (for "most common services")
 */
export function industryIntro(industry, facets, cities, services) {
  const serving = facets.filter((f) => f.industries.includes(industry.slug));
  return categoryIntro({
    label: lowerLabel(industry.label),
    lead: (n, where) =>
      `${firms(n)} on FindFinancePros list ${lowerLabel(industry.label)} among the industries they serve, ${where}.`,
    group: serving,
    cities,
    related: rank(serving, (f) => f.services),
    relatedLabel: labeller(services),
    relatedSentence: (phrase) => `The services these firms list most often are ${phrase}.`,
  });
}

function categoryIntro({ lead, group, cities, related, relatedLabel, relatedSentence }) {
  const n = group.length;
  if (!n) return [];

  const cityBySlug = new Map((cities || []).map((c) => [c.slug, c]));
  const citySlugs = new Set(group.map((f) => f.city).filter((s) => cityBySlug.has(s)));
  const regions = new Set(group.map((f) => `${f.country}|${f.province}`).filter(Boolean));
  const us = group.filter((f) => f.country === 'United States').length;
  const ca = group.filter((f) => f.country === 'Canada').length;

  const cityWord = `${citySlugs.size} cit${citySlugs.size === 1 ? 'y' : 'ies'}`;
  const regionNoun = us && ca ? 'states and provinces' : us ? 'states' : 'provinces';
  const regionWord =
    regions.size === 1 ? `1 ${us ? 'state' : 'province'}` : `${regions.size} ${regionNoun}`;
  const first = [lead(n, `in ${cityWord} across ${regionWord}`)];

  if (us && ca) {
    first.push(`${us.toLocaleString('en-US')} are in the United States and ${ca.toLocaleString('en-US')} in Canada.`);
  } else if (us || ca) {
    first.push(`All of them are in ${us ? 'the United States' : 'Canada'}.`);
  }

  const cityRank = rank(group, (f) => [f.city]);
  const topCities = rankedPhrase(
    cityRank,
    (slug) => {
      const c = cityBySlug.get(slug);
      return c ? `${c.label}, ${c.province}` : null;
    }
  );
  // Only worth saying when some city has more than one firm.
  if (topCities && citySlugs.size > 1 && (cityRank[0]?.[1] || 0) > 1) {
    first.push(`The largest groups are in ${topCities}.`);
  }

  const paras = [first.join(' ')];
  const rel = rankedPhrase(related, relatedLabel);
  if (rel && n > 1) paras.push(relatedSentence(rel));
  return paras;
}

/**
 * @param city     { slug, label, province, country }
 * @param service  { slug, label }
 * @param facets   all active firm facets
 * @param services service rows (for "also offer")
 */
export function comboIntro(city, service, facets, services) {
  const here = facets.filter((f) => f.city === city.slug && f.services.includes(service.slug));
  const n = here.length;
  if (!n) return [];
  const label = lowerLabel(service.label);
  const sentences = [
    `FindFinancePros lists ${firms(n)} in ${city.label}, ${city.province} that ${n === 1 ? 'offers' : 'offer'} ${label}.`,
  ];
  const rel = rankedPhrase(rank(here, (f) => f.services, service.slug), labeller(services), 3, false);
  if (rel) {
    sentences.push(
      n === 1 ? `It also lists ${rel}.` : `Many of these firms also offer ${rel}.`
    );
  }
  const free = here.filter((f) => f.freeConsultation).length;
  if (free > 0 && n > 1) {
    sentences.push(`${free} of them say they offer a free first consultation.`);
  }
  return [sentences.join(' ')];
}

/** Short page description for <meta name="description">, kept under ~160 chars. */
export function trimDescription(text, max = 158) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}
