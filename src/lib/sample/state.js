// SAMPLE BRANCH ONLY. Never merge. One invented firm; edits live in the
// visitor's own cookies. No database, no email.
import zlib from 'node:zlib';
import { cookies } from 'next/headers';

const OLD = `Sample Accounting Co. is presented on its website as a full-service accounting firm in Toronto. The firm works with owner-managed companies, trades and independent professionals, and describes bookkeeping, year-end statements and corporate tax returns as its main services.

This is the longer write-up that was put together from public sources. A firm could not see or change it on the dashboard, so it stayed on the page after the firm edited its description.`;
const other = (i, name) => ({ id: `s${i}`, slug: `sample-firm-${i}`, name, city: 'toronto', city_label: 'Toronto', province: 'Ontario', country: 'Canada', services: ['bookkeeping', 'tax-advisory'].slice(0, 1 + (i % 2)), industries: [], description: 'Another invented firm, here so that the list has more than one entry.', long_description: OLD.replace('Sample Accounting Co.', name), status: 'active', plan: 'free', priority_score: 0, claimed: false, team: [], certifications: [], languages: [], created_at: '2026-06-01T00:00:00Z', updated_at: '2026-06-01T00:00:00Z' });
const seed = () => ({
  _users: [{ id: 'u1', token: 'sample', email: 'owner@sample.example.org' }],
  firms: [
    { id: 'f1', slug: 'sample-accounting', name: 'Sample Accounting Co.', contact: 'Team', title: 'CPA', tagline: 'Bookkeeping and tax for owner-managed companies', min_engagement: 'Starting at $500 a month', team_size: '10', city: 'toronto', city_label: 'Toronto', province: 'Ontario', country: 'Canada', services: ['bookkeeping', 'tax-advisory'], industries: [], description: 'Bookkeeping and corporate tax for owner-managed companies in Toronto.', long_description: OLD, website: 'https://sample.example.org', email: 'hello@sample.example.org', phone: '416-555-0100', logo_url: 'https://web.example.org/logo.png', status: 'active', plan: 'free', priority_score: 0, claimed: true, leads_opt_out: false, team: [{ name: 'Alex Sample', title: 'Partner', credentials: 'CPA' }], certifications: ['CPA'], languages: ['English'], created_at: '2026-06-01T00:00:00Z', updated_at: '2026-06-01T00:00:00Z' },
    ...['North Sample LLP', 'Sample & Partners', 'Example Books', 'Example Tax Co.', 'Placeholder CPA'].map((n, i) => other(i + 1, n)),
  ],
  firm_users: [{ id: 'l1', firm_id: 'f1', user_id: 'u1', email: 'owner@sample.example.org', role: 'owner' }],
  firm_edit_log: [], firm_change_requests: [], firm_claims: [], firm_view_days: [], lead_deliveries: [], leads: [], industries: [['construction', 'Construction'], ['healthcare', 'Healthcare'], ['hospitality', 'Hospitality'], ['professional-services', 'Professional Services'], ['real-estate', 'Real Estate'], ['retail', 'Retail'], ['technology', 'Technology']].map(([slug, label]) => ({ slug, label })), blog_posts: [],
  services: [['bookkeeping', 'Bookkeeping'], ['tax-advisory', 'Tax Advisory'], ['fractional-cfo', 'Fractional CFO'], ['audit-assurance', 'Audit & Assurance']].map(([slug, label]) => ({ slug, label })),
  cities: [{ slug: 'toronto', label: 'Toronto', province: 'Ontario', country: 'Canada' }, { slug: 'ottawa', label: 'Ottawa', province: 'Ontario', country: 'Canada' }],
});

let loadedFor = null;
export async function loadState(db) {
  const jar = await cookies();
  if (loadedFor === jar) return;
  loadedFor = jar;
  db.tables = seed();
  const packed = [0, 1, 2, 3].map((i) => jar.get(`ffp-sample-${i}`)?.value || '').join('');
  if (!packed) return;
  try {
    const s = JSON.parse(zlib.inflateRawSync(Buffer.from(packed, 'base64url')).toString());
    Object.assign(db.tables.firms[0], s.firm);
    db.tables.firm_edit_log = s.log;
    db.tables.firm_change_requests = s.changes;
  } catch {}
}

export async function saveState(db) {
  const jar = await cookies();
  const packed = zlib
    .deflateRawSync(JSON.stringify({ firm: db.tables.firms[0], log: db.tables.firm_edit_log.slice(-6), changes: db.tables.firm_change_requests.slice(-4) }))
    .toString('base64url');
  for (let i = 0; i < 4; i += 1) jar.set(`ffp-sample-${i}`, packed.slice(i * 3500, (i + 1) * 3500), { path: '/', maxAge: 86400 });
}
