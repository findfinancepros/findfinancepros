// Pure matching logic for lead routing. No database or network calls here, so
// it can be tested with plain fixture rows (scripts/test-lead-routing.mjs).

/** Old service slugs that were merged into others (migration 0003). */
export const SERVICE_ALIASES = {
  'tax-services': 'tax-advisory',
  'business-advisory': 'advisory',
};

export const DEFAULT_MAX_FIRMS = 3;

/** How far back delivery counts reach when spreading leads between firms. */
export const ROTATION_WINDOW_DAYS = 30;

const EMAIL_RE = /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i;

export function isValidEmail(value) {
  return typeof value === 'string' && value.length <= 254 && EMAIL_RE.test(value.trim());
}

/** Lowercased, deduplicated service slugs with old aliases mapped forward. */
export function normalizeServices(list) {
  if (!Array.isArray(list)) return [];
  const out = new Set();
  for (const raw of list) {
    if (typeof raw !== 'string') continue;
    const slug = raw.trim().toLowerCase();
    if (!slug || slug.length > 60) continue;
    out.add(SERVICE_ALIASES[slug] || slug);
  }
  return [...out];
}

/** City slugs are lowercase with hyphens. Older inquiry rows stored labels. */
export function normalizeCity(value) {
  if (typeof value !== 'string') return '';
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/** Paid or featured firms sort first. Today only plan='featured' exists. */
export function isPriorityFirm(firm) {
  return firm.plan === 'featured' || (firm.priority_score || 0) >= 100;
}

/** Can this firm receive a lead at all? */
export function isReachable(firm) {
  return (
    firm &&
    firm.status === 'active' &&
    !firm.leads_opt_out &&
    isValidEmail(firm.email || '')
  );
}

function overlapCount(firmServices, requested) {
  if (!requested.length) return 0;
  const have = new Set(normalizeServices(firmServices || []));
  return requested.filter((s) => have.has(s)).length;
}

// Small deterministic hash so ties break the same way for the same lead
// (repeatable in tests) but differently across leads (fair rotation).
function tieBreak(seed, id) {
  let h = 2166136261;
  const str = `${seed}:${id}`;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Rank candidate firms for one scope (city or province).
 *
 * A firm qualifies when it is reachable and, if the visitor picked services,
 * offers at least one of them. Order:
 *   1. priority firms (featured or paid) first
 *   2. more of the requested services first
 *   3. fewer leads received in the last 30 days first (spreads leads around)
 *   4. a per-lead tie-break, so equal firms take turns
 */
export function rankCandidates(firms, { services, recentCounts = {}, seed = '' }) {
  const requested = normalizeServices(services);
  return firms
    .filter(isReachable)
    .map((firm) => ({ firm, overlap: overlapCount(firm.services, requested) }))
    .filter(({ overlap }) => requested.length === 0 || overlap > 0)
    .sort((a, b) => {
      const pa = isPriorityFirm(a.firm) ? 1 : 0;
      const pb = isPriorityFirm(b.firm) ? 1 : 0;
      if (pa !== pb) return pb - pa;
      if ((b.firm.priority_score || 0) !== (a.firm.priority_score || 0)) {
        return (b.firm.priority_score || 0) - (a.firm.priority_score || 0);
      }
      if (a.overlap !== b.overlap) return b.overlap - a.overlap;
      const ra = recentCounts[a.firm.id] || 0;
      const rb = recentCounts[b.firm.id] || 0;
      if (ra !== rb) return ra - rb;
      return tieBreak(seed, a.firm.id) - tieBreak(seed, b.firm.id);
    })
    .map(({ firm, overlap }) => ({ firm, overlap }));
}

/**
 * Choose the firms for a lead.
 *
 * @param {object} args
 * @param {string[]} args.services  requested service slugs
 * @param {object[]} args.cityFirms active firms in the lead's city
 * @param {object[]} args.provinceFirms active firms in the same province/state
 *                                      (only used when the city has no match)
 * @param {object|null} args.referringFirm firm whose page the visitor came from
 * @param {object} args.recentCounts firm id -> leads received in last 30 days
 * @param {string} args.seed lead id, for the tie-break
 * @param {number} args.max
 * @returns {{ picks: {firm, scope, overlap}[], scope: string, note: string }}
 */
export function chooseFirms({
  services = [],
  cityFirms = [],
  provinceFirms = [],
  referringFirm = null,
  recentCounts = {},
  seed = '',
  max = DEFAULT_MAX_FIRMS,
  cityLabel = '',
  provinceLabel = '',
}) {
  const picks = [];
  const usedIds = new Set();
  const usedEmails = new Set();

  function add(firm, scope, overlap) {
    if (picks.length >= max) return;
    const email = String(firm.email || '').trim().toLowerCase();
    // Multi-office listings can share one inbox: send that inbox one copy.
    if (usedIds.has(firm.id) || usedEmails.has(email)) return;
    usedIds.add(firm.id);
    usedEmails.add(email);
    picks.push({ firm, scope, overlap });
  }

  // The visitor came from this firm's page, so it goes first if it can receive
  // leads, whatever services it lists.
  if (referringFirm && isReachable(referringFirm)) {
    add(referringFirm, 'referring_firm', 0);
  }

  const cityRanked = rankCandidates(cityFirms, { services, recentCounts, seed });
  for (const { firm, overlap } of cityRanked) add(firm, 'city', overlap);

  const cityCount = picks.filter((p) => p.scope === 'city').length;
  let scope = cityCount > 0 ? 'city' : 'none';

  // Fallback: no matching firm in the city, so look across the province or
  // state. The directory has no coordinates, so "nearby" means same
  // province/state for now.
  if (cityCount === 0 && provinceFirms.length) {
    const provRanked = rankCandidates(provinceFirms, { services, recentCounts, seed });
    for (const { firm, overlap } of provRanked) add(firm, 'province', overlap);
    if (picks.some((p) => p.scope === 'province')) scope = 'province';
  }

  if (picks.length && scope === 'none') scope = 'referring_firm';

  const requested = normalizeServices(services);
  const svc = requested.length ? requested.join(', ') : 'any service';
  let note;
  if (scope === 'city') {
    note = `${picks.length} firm(s) in ${cityLabel || 'the city'} offering ${svc}`;
  } else if (scope === 'province') {
    note = `No match in ${cityLabel || 'the city'}; ${picks.length} firm(s) elsewhere in ${provinceLabel || 'the province/state'} offering ${svc}`;
  } else if (scope === 'referring_firm') {
    note = `Only the referring firm; no other firm in ${cityLabel || 'the city'} or ${provinceLabel || 'its province/state'} offers ${svc}`;
  } else {
    note = `No firm with an email in ${cityLabel || 'the city'} or ${provinceLabel || 'its province/state'} offers ${svc}`;
  }
  if (referringFirm && scope !== 'referring_firm' && picks[0]?.scope === 'referring_firm') {
    note += ', plus the firm whose page the visitor came from';
  }

  return { picks, scope, note };
}
