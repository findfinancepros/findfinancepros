// Tests for firm claims logic. Nothing here talks to Supabase or Resend.
//   node scripts/test-claims.mjs
// Database rules (row level security, column grants, edit log trigger) are
// tested separately against a local Postgres, see supabase/README.md.
import assert from 'node:assert/strict';
import { checkDomainMatch, websiteDomain, emailDomain } from '../src/lib/claims/domain.js';
import { decideClaim } from '../src/lib/claims/decide.js';
import { checkEdits, needsConfirmation, normalizeWebsite, SERVER_SAVED } from '../src/lib/claims/validate.js';
import { listingChecklist } from '../src/lib/claims/checklist.js';
import { claimResultEmail } from '../src/lib/claims/emails.js';
import { claimsConfig, mayReceiveCode, isAdminEmail } from '../src/lib/claims/config.js';
import { firmEmail } from '../src/lib/leadRouting/emails.js';

let n = 0;
const t = (name, fn) => {
  fn();
  n += 1;
};

t('website domain strips www and paths', () => {
  assert.equal(websiteDomain('https://www.ABCaccounting.com/about'), 'abcaccounting.com');
  assert.equal(websiteDomain('abc.ca'), 'abc.ca');
  assert.equal(websiteDomain(''), '');
  assert.equal(emailDomain('Jo@ABC.com'), 'abc.com');
});

t('domain match: same domain and subdomains', () => {
  assert.equal(checkDomainMatch('jo@abcaccounting.com', 'https://www.abcaccounting.com').match, true);
  assert.equal(checkDomainMatch('jo@mail.abcaccounting.com', 'abcaccounting.com').match, true);
  assert.equal(checkDomainMatch('jo@abcaccounting.com', 'https://toronto.abcaccounting.com').match, true);
});

t('domain match: refuses webmail, other domains, shared hosts, missing site', () => {
  assert.equal(checkDomainMatch('jo@gmail.com', 'https://gmail.com').match, false);
  assert.equal(checkDomainMatch('jo@gmail.com', 'https://abc.com').match, false);
  assert.equal(checkDomainMatch('jo@other.com', 'https://abc.com').match, false);
  assert.equal(checkDomainMatch('jo@notabc.com', 'https://abc.com').match, false, 'suffix without a dot is not a match');
  assert.equal(checkDomainMatch('jo@google.com', 'https://sites.google.com/view/abc').match, false);
  assert.equal(checkDomainMatch('jo@abc.wixsite.com', 'https://abc.wixsite.com/home').match, false);
  assert.equal(checkDomainMatch('jo@abc.com', '').match, false);
  assert.equal(checkDomainMatch('fahad@findfinancepros.com', 'https://fpnapeople.io').match, false);
});

const firm = { id: 'f1', website: 'https://abc.com', email: 'info@abc.com' };

t('decide: domain match on an unclaimed listing is approved', () => {
  const d = decideClaim({ firm, email: 'jo@abc.com', owner: null, userId: 'u1' });
  assert.equal(d.outcome, 'approved');
  assert.equal(d.method, 'domain_match');
});

t('decide: webmail goes to review and notes a listed-email match', () => {
  const d = decideClaim({ firm: { ...firm, email: 'abc.firm@gmail.com' }, email: 'abc.firm@gmail.com', owner: null, userId: 'u1' });
  assert.equal(d.outcome, 'pending');
  assert.equal(d.kind, 'claim');
  assert.equal(d.matchesListedEmail, true);
});

t('decide: a claimed listing becomes a dispute, even with a matching domain', () => {
  const d = decideClaim({ firm, email: 'jo@abc.com', owner: { user_id: 'u9', email: 'old@abc.com' }, userId: 'u1' });
  assert.equal(d.outcome, 'pending');
  assert.equal(d.kind, 'dispute');
  assert.match(d.reason, /old@abc\.com/);
});

t('decide: the current owner claiming again is a no-op', () => {
  const d = decideClaim({ firm, email: 'jo@abc.com', owner: { user_id: 'u1', email: 'jo@abc.com' }, userId: 'u1' });
  assert.equal(d.outcome, 'already_yours');
});

const current = {
  name: 'ABC Accounting',
  city: 'toronto',
  description: 'Old',
  services: ['bookkeeping'],
  phone: '416 555 0100',
  email: 'info@abc.com',
  website: 'https://abc.com',
  leads_opt_out: false,
};
const ref = { serviceSlugs: ['bookkeeping', 'tax-advisory', 'fractional-cfo'], citySlugs: ['toronto', 'ottawa'] };

t('edits: live fields change at once, name and city wait', () => {
  const r = checkEdits(
    { description: 'New', services: ['bookkeeping', 'tax-advisory'], name: 'ABC Accounting LLP', city: 'ottawa', website: 'abc.com' },
    current,
    ref
  );
  assert.deepEqual(r.errors, []);
  assert.deepEqual(Object.keys(r.live).sort(), ['description', 'services']);
  assert.deepEqual(r.pending.map((p) => p.field), ['name', 'city']);
  assert.equal(needsConfirmation(r.live, r.pending), true);
});

t('edits: unchanged form sends nothing', () => {
  const r = checkEdits({ ...current, services: ['bookkeeping'] }, current, ref);
  assert.deepEqual(r.live, {});
  assert.deepEqual(r.pending, []);
});

t('edits: the page text is saved, emptied, or left alone', () => {
  const firm = { ...current, long_description: 'One.\n\nTwo.' };
  assert.deepEqual(checkEdits({ about: 'One.\r\n\r\nTwo.' }, firm, ref).live, {});
  assert.deepEqual(checkEdits({ about: ' Ours. ' }, firm, ref).live, { long_description: 'Ours.' });
  assert.deepEqual(checkEdits({ about: '' }, firm, ref).live, { long_description: null });
});

t('edits: bad values are refused', () => {
  assert.ok(checkEdits({ services: ['made-up'] }, current, ref).errors.length);
  assert.ok(checkEdits({ services: [] }, current, ref).errors.length);
  assert.ok(checkEdits({ email: 'nope' }, current, ref).errors.length);
  assert.ok(checkEdits({ website: 'javascript:alert(1)' }, current, ref).errors.length);
  assert.ok(checkEdits({ city: 'atlantis' }, current, ref).errors.length);
  assert.ok(checkEdits({ phone: 'call me' }, current, ref).errors.length);
  assert.ok(checkEdits({ description: 'x'.repeat(501) }, current, ref).errors.length);
  assert.ok(checkEdits({ description: '' }, current, ref).errors.length);
  assert.ok(checkEdits({ about: 'x'.repeat(3001) }, current, ref).errors.length);
  assert.equal(normalizeWebsite('ftp://abc.com'), null);
});

t('edits: pausing requests needs no accuracy confirmation', () => {
  const r = checkEdits({ leadsPaused: true }, current, ref);
  assert.equal(r.live.leads_opt_out, true);
  assert.equal(needsConfirmation(r.live, r.pending), false);
});

t('config: previews only send codes to test addresses; production to anyone', () => {
  const preview = claimsConfig({ CLAIMS_ENABLED: 'true', VERCEL_ENV: 'preview', VERCEL_URL: 'x.vercel.app' });
  assert.equal(mayReceiveCode('fahad@findfinancepros.com', preview), true);
  assert.equal(mayReceiveCode('someone@realfirm.com', preview), false);
  assert.equal(preview.baseUrl, 'https://x.vercel.app');
  const prod = claimsConfig({ CLAIMS_ENABLED: 'true', VERCEL_ENV: 'production' });
  assert.equal(mayReceiveCode('someone@realfirm.com', prod), true);
  assert.equal(isAdminEmail('Fahad@FindFinancePros.com', prod), true);
  assert.equal(isAdminEmail('someone@realfirm.com', prod), false);
  assert.equal(claimsConfig({}).enabled, false);
});

t('firm email: claim link only when given', () => {
  const lead = { name: 'Sam', cityLabel: 'Toronto', provinceLabel: 'ON' };
  const f = { name: 'ABC', email: 'info@abc.com' };
  const off = firmEmail({ lead, firm: f, labels: ['Bookkeeping'], scope: 'city', stopUrl: 'https://s' });
  assert.match(off.text, /coming soon/);
  const on = firmEmail({ lead, firm: f, labels: ['Bookkeeping'], scope: 'city', stopUrl: 'https://s', claimUrl: 'https://www.findfinancepros.com/claim/abc' });
  assert.match(on.text, /claim\/abc/);
  assert.match(on.html, /href="https:\/\/www\.findfinancepros\.com\/claim\/abc"/);
  const claimed = firmEmail({ lead, firm: f, labels: ['Bookkeeping'], scope: 'city', stopUrl: 'https://s', dashboardUrl: 'https://www.findfinancepros.com/dashboard' });
  assert.match(claimed.text, /dashboard/);
  for (const m of [off, on, claimed]) assert.ok(!/\u2014/.test(m.text + m.html), 'no em dashes');
});

// A listing as it was collected from the web, before the firm claimed it.
const collected = {
  ...current,
  slug: 'abc',
  long_description: 'x'.repeat(400),
  logo_url: 'https://static.example.com/logo.png',
  contact: 'Team',
  title: 'CPA',
  tagline: 'Old line',
  min_engagement: 'From $500 a month',
  service_area: null,
  linkedin: null,
  team_size: '11-50',
  year_founded: null,
  free_consultation: false,
  languages: ['English'],
  certifications: ['CPA (Ontario, Canada)'],
  industries: ['healthcare', 'non-profit'],
  team: [{ name: 'Jo Doe', title: 'Partner', credentials: null }],
};
const ref2 = { ...ref, industrySlugs: ['healthcare', 'retail'] };
const formOf = (f) => ({
  contact: f.contact, contactTitle: f.title, tagline: f.tagline, pricing: f.min_engagement, serviceArea: f.service_area || '',
  linkedin: f.linkedin || '', teamSize: f.team_size, yearFounded: '', freeConsultation: f.free_consultation,
  languages: f.languages.join(', '), certifications: f.certifications.join(', '), industries: f.industries,
  team: f.team.map((m) => ({ name: m.name, title: m.title || '', credentials: m.credentials || '' })),
});

t('details: saving the form untouched changes nothing, whatever was collected', () => {
  assert.deepEqual(checkEdits(formOf(collected), collected, ref2), { live: {}, pending: [], errors: [] });
});

t('details: every one can be changed or emptied, and only by the server', () => {
  const r = checkEdits(
    { contact: 'Sam Lee', contactTitle: '', tagline: ' New  line ', pricing: '', serviceArea: 'Ontario', linkedin: 'linkedin.com/company/abc',
      teamSize: '8', yearFounded: '2012', freeConsultation: true, languages: 'English, french, English', certifications: '',
      industries: ['retail', 'non-profit'], team: [{ name: 'Sam Lee', title: '', credentials: 'CPA' }, { name: '', title: '', credentials: '' }] },
    collected, ref2);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.live, {
    contact: 'Sam Lee', title: null, tagline: 'New line', min_engagement: null, service_area: 'Ontario',
    linkedin: 'https://linkedin.com/company/abc', team_size: '8', year_founded: 2012, free_consultation: true,
    languages: ['English', 'french'], certifications: [], industries: ['retail', 'non-profit'],
    team: [{ name: 'Sam Lee', title: null, credentials: 'CPA' }],
  });
  for (const k of Object.keys(r.live)) assert.ok(SERVER_SAVED.includes(k), k);
  assert.equal(needsConfirmation(r.live, r.pending), true);
});

t('details: bad values are refused', () => {
  const bad = [
    { linkedin: 'https://evil.com/linkedin.com' }, { linkedin: 'https://notlinkedin.com/x' }, { teamSize: 'many' }, { yearFounded: '1492' },
    { yearFounded: String(new Date().getUTCFullYear() + 1) }, { industries: ['made-up'] }, { team: [{ name: '', title: 'Partner' }] },
    { tagline: 'x'.repeat(161) }, { languages: 'x'.repeat(61) }, { team: Array.from({ length: 41 }, () => ({ name: 'A' })) },
  ];
  for (const b of bad) {
    const r = checkEdits(b, collected, ref2);
    assert.equal(r.errors.length, 1, JSON.stringify(b).slice(0, 60));
    assert.deepEqual(r.live, {});
  }
});

t('to-do list: a web logo and a stand-in contact do not count as done', () => {
  const open = (f) => listingChecklist(f).filter((i) => !i.done).map((i) => i.key);
  assert.deepEqual(open(collected), ['logo', 'contact']);
  assert.deepEqual(open({ ...collected, contact: 'Jo Doe', logo_url: 'https://x.supabase.co/storage/v1/object/public/firm-logos/1/2.png' }), []);
  assert.deepEqual(open({}), ['about', 'requests', 'logo', 'contact', 'industries', 'languages']);
});

t('approval email: names what is missing, at most three, and nothing promotional', () => {
  const urls = { firmUrl: 'https://www.findfinancepros.com/professional/abc', dashboardUrl: 'https://www.findfinancepros.com/dashboard' };
  const m = claimResultEmail({ firm: { ...collected, name: 'A & B <Co>' }, status: 'approved', ...urls });
  assert.match(m.text, /Two things are worth doing first/);
  assert.match(m.text, /Upload your logo/);
  assert.match(m.text, /we email it to info@abc\.com/);
  assert.ok(m.text.includes(urls.firmUrl) && m.text.includes(urls.dashboardUrl));
  assert.ok(m.html.includes('A &amp; B &lt;Co&gt;') && !m.html.includes('<Co>'));
  const all = claimResultEmail({ firm: { name: 'Bare' }, status: 'approved', ...urls });
  assert.equal(all.text.match(/^- /gm).length, 3);
  const none = claimResultEmail({ firm: { ...collected, contact: 'Jo', logo_url: '/public/firm-logos/a.png' }, status: 'approved', ...urls });
  assert.ok(!/worth doing/.test(none.text));
  for (const x of [m, all, none]) {
    assert.ok(!/\u2014/.test(x.text + x.html), 'no em dashes');
    assert.ok(!/premium|upgrade|newsletter|offer/i.test(x.text), 'account only');
    assert.match(x.text, /Suite 1400/);
  }
  assert.match(claimResultEmail({ firm, status: 'pending', ...urls }).subject, /We received your claim/);
});

console.log(`${n} tests passed`);
