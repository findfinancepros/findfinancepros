// Tests for lead routing with an in-memory database and a fake email sender.
// Nothing here talks to Supabase or Resend.
//   node scripts/test-lead-routing.mjs
import assert from 'node:assert/strict';
import { handleLead, releaseLead } from '../src/lib/leadRouting/route.js';
import { chooseFirms, normalizeServices } from '../src/lib/leadRouting/match.js';
import { stopToken, verifyStopToken, verifyReleaseToken } from '../src/lib/leadRouting/guard.js';

// ---------------------------------------------------------------------------
// Tiny fake of the supabase-js query builder, enough for route.js.
// ---------------------------------------------------------------------------
function fakeDb(seed) {
  const tables = JSON.parse(JSON.stringify(seed));
  let idn = 0;
  const uid = () => `00000000-0000-0000-0000-${String(++idn).padStart(12, '0')}`;

  function builder(name) {
    const st = { filters: [], op: 'select', head: false, count: null, payload: null, returning: false };
    const rows = () => (tables[name] ||= []);
    const match = (r) => st.filters.every((f) => f(r));
    const api = {
      select(_cols, opts = {}) {
        if (st.op === 'select') st.op = 'select';
        else st.returning = true;
        st.head = !!opts.head;
        st.count = opts.count || null;
        return api;
      },
      eq(c, v) { st.filters.push((r) => r[c] === v); return api; },
      neq(c, v) { st.filters.push((r) => r[c] !== v); return api; },
      gte(c, v) { st.filters.push((r) => String(r[c]) >= v); return api; },
      in(c, vs) { st.filters.push((r) => vs.includes(r[c])); return api; },
      ilike(c, v) {
        const rx = new RegExp(`^${v.replace(/\\([\\%_])|([.*+?^${}()|[\]\\])|%|_/g, (m, e, s2) => (e ? `\\${e}` : s2 ? `\\${s2}` : m === '%' ? '.*' : '.'))}$`, 'is');
        st.filters.push((r) => rx.test(String(r[c] ?? '')));
        return api;
      },
      limit() { return api; },
      not(c, op, v) { if (op === 'is' && v === null) st.filters.push((r) => r[c] !== null && r[c] !== undefined); return api; },
      insert(p) { st.op = 'insert'; st.payload = p; return api; },
      update(p) { st.op = 'update'; st.payload = p; return api; },
      maybeSingle() { st.single = 'maybe'; return api; },
      single() { st.single = 'one'; return api; },
      then(resolve, reject) {
        try { resolve(run()); } catch (e) { reject(e); }
      },
    };
    function run() {
      if (st.op === 'insert') {
        const row = { id: uid(), created_at: new Date().toISOString(), ...st.payload };
        if (name === 'lead_deliveries') {
          const dup = rows().some((r) => r.lead_id === row.lead_id && r.firm_id === row.firm_id);
          if (dup) return { data: null, error: { code: '23505', message: 'duplicate key' } };
        }
        rows().push(row);
        return { data: st.returning ? { id: row.id } : null, error: null };
      }
      if (st.op === 'update') {
        const hit = rows().filter(match);
        hit.forEach((r) => Object.assign(r, st.payload));
        return { data: st.single ? hit[0] || null : hit, error: null };
      }
      const hit = rows().filter(match);
      if (st.head) return { count: hit.length, data: null, error: null };
      if (st.single) return { data: hit[0] || null, error: null };
      return { data: hit, error: null };
    }
    return api;
  }
  return { from: builder, tables };
}

function fakeResend({ failFor = [] } = {}) {
  const sent = [];
  return {
    sent,
    emails: {
      async send(m) {
        const to = Array.isArray(m.to) ? m.to : [m.to];
        if (to.some((t) => failFor.includes(t))) return { data: null, error: { message: 'simulated failure' } };
        sent.push({ ...m, to });
        return { data: { id: `re_${sent.length}` }, error: null };
      },
    },
  };
}

// ---------------------------------------------------------------------------
// Fixture data, shaped like the live tables.
// ---------------------------------------------------------------------------
const firm = (o) => ({
  status: 'active', plan: 'free', priority_score: 0, leads_opt_out: false, services: [], country: 'Canada', ...o,
});
const SEED = {
  services: [
    { slug: 'bookkeeping', label: 'Bookkeeping' },
    { slug: 'tax-advisory', label: 'Tax Advisory' },
    { slug: 'fractional-cfo', label: 'Fractional CFO' },
    { slug: 'wealth-management', label: 'Wealth Management' },
  ],
  cities: [
    { slug: 'toronto', label: 'Toronto', province: 'Ontario', country: 'Canada' },
    { slug: 'vaughan', label: 'Vaughan', province: 'Ontario', country: 'Canada' },
    { slug: 'barrie', label: 'Barrie', province: 'Ontario', country: 'Canada' },
  ],
  firms: [
    firm({ id: 'f1', slug: 'alpha', name: 'Alpha Books', email: 'a@alpha.test', city: 'toronto', city_label: 'Toronto', province: 'Ontario', services: ['bookkeeping'] }),
    firm({ id: 'f2', slug: 'beta', name: 'Beta Tax', email: 'b@beta.test', city: 'toronto', city_label: 'Toronto', province: 'Ontario', services: ['tax-advisory', 'bookkeeping'] }),
    firm({ id: 'f3', slug: 'gamma', name: 'Gamma CFO', email: 'g@gamma.test', city: 'toronto', city_label: 'Toronto', province: 'Ontario', services: ['fractional-cfo'] }),
    firm({ id: 'f4', slug: 'delta', name: 'Delta (no email)', email: null, city: 'toronto', city_label: 'Toronto', province: 'Ontario', services: ['bookkeeping'] }),
    firm({ id: 'f5', slug: 'eps', name: 'Epsilon (opted out)', email: 'e@eps.test', leads_opt_out: true, city: 'toronto', city_label: 'Toronto', province: 'Ontario', services: ['bookkeeping'] }),
    firm({ id: 'f6', slug: 'zeta', name: 'Zeta (inactive)', email: 'z@zeta.test', status: 'inactive', city: 'toronto', city_label: 'Toronto', province: 'Ontario', services: ['bookkeeping'] }),
    firm({ id: 'f7', slug: 'eta', name: 'Eta Books', email: 'h@eta.test', city: 'toronto', city_label: 'Toronto', province: 'Ontario', services: ['bookkeeping'] }),
    firm({ id: 'f8', slug: 'theta', name: 'Theta Books', email: 't@theta.test', city: 'toronto', city_label: 'Toronto', province: 'Ontario', services: ['bookkeeping'] }),
    firm({ id: 'f9', slug: 'iota', name: 'Iota Featured', email: 'i@iota.test', plan: 'featured', priority_score: 100, city: 'toronto', city_label: 'Toronto', province: 'Ontario', services: ['bookkeeping'] }),
    firm({ id: 'f10', slug: 'kappa', name: 'Kappa Barrie CFO', email: 'k@kappa.test', city: 'barrie', city_label: 'Barrie', province: 'Ontario', services: ['fractional-cfo'] }),
    firm({ id: 'f11', slug: 'alpha-2', name: 'Alpha Books North', email: 'A@alpha.test', city: 'toronto', city_label: 'Toronto', province: 'Ontario', services: ['bookkeeping'] }),
  ],
  leads: [],
  lead_deliveries: [],
};

const ENV_PROD = { LEAD_ROUTING_ENABLED: 'true', LEAD_ROUTING_SECRET: 's3cret', VERCEL_ENV: 'production' };
const ENV_TEST = { ...ENV_PROD, VERCEL_ENV: 'preview', VERCEL_URL: 'ffp-preview.vercel.app', LEAD_ROUTING_TEST_TO: 'owner@test.test' };
const human = (o) => ({ audience: 'client', name: 'Pat Doe', email: 'pat@client.test', city: 'toronto', servicesNeeded: ['bookkeeping'], message: 'Need monthly books.', elapsedMs: 20000, ...o });

let passed = 0;
async function test(name, fn) {
  await fn();
  passed += 1;
  console.log(`ok - ${name}`);
}

const noDash = (s) => assert.ok(!/\u2014/.test(s), 'em dash found in copy');
const noCpaFirm = (s) => assert.ok(!/CPA firm/i.test(s), '"CPA firm" found in copy');

await test('city match: 3 firms, featured first, skips no-email, opted-out, inactive, shared inbox', async () => {
  const db = fakeDb(SEED);
  const rs = fakeResend();
  const r = await handleLead({ input: human(), ip: '1.1.1.1', supabase: db, resend: rs, env: ENV_PROD });
  assert.equal(r.status, 200);
  assert.equal(r.body.matched, 3);
  const dels = db.tables.lead_deliveries;
  assert.equal(dels.length, 3);
  assert.equal(dels[0].firm_id, 'f9', 'featured firm first');
  const ids = dels.map((d) => d.firm_id);
  for (const bad of ['f4', 'f5', 'f6', 'f3']) assert.ok(!ids.includes(bad), `${bad} must not get it`);
  assert.ok(!(ids.includes('f1') && ids.includes('f11')), 'one copy per shared inbox');
  assert.ok(dels.every((d) => d.status === 'sent'));
  const firmMails = rs.sent.filter((m) => m.subject.startsWith('New client request'));
  assert.equal(firmMails.length, 3);
  for (const m of firmMails) {
    assert.equal(m.replyTo, 'pat@client.test');
    assert.match(m.headers['List-Unsubscribe'], /api\/leads\/stop\?f=/);
    assert.match(m.text, /FPnA People Inc\., Suite 1400, 18 King St E, Toronto, ON M5C 1C4/);
    assert.match(m.text, /To stop receiving client requests/);
    assert.match(m.text, /Free listing claims are coming soon/);
    assert.ok(!/https?:\/\/[^\s]*claim/i.test(m.html), 'no claim URL');
    noDash(m.html + m.text + m.subject); noCpaFirm(m.html + m.text);
  }
  const visitor = rs.sent.find((m) => m.to[0] === 'pat@client.test');
  assert.equal(visitor.subject, 'Your request went to 3 firms');
  noDash(visitor.html + visitor.text);
  const owner = rs.sent.find((m) => m.to[0] === 'fahad@findfinancepros.com');
  assert.match(owner.subject, /New lead sent to 3 firms \(Toronto\)/);
  noDash(owner.html + owner.text + owner.subject);
  assert.equal(db.tables.leads[0].routing_status, 'routed');
});

await test('province fallback when the city has no firm for the service', async () => {
  const db = fakeDb(SEED);
  const rs = fakeResend();
  const r = await handleLead({ input: human({ city: 'vaughan', servicesNeeded: ['fractional-cfo'] }), ip: '1.1.1.2', supabase: db, resend: rs, env: ENV_PROD });
  assert.equal(r.body.matched, 2); // Gamma (Toronto) and Kappa (Barrie)
  assert.ok(db.tables.lead_deliveries.every((d) => d.match_scope === 'province'));
  const v = rs.sent.find((m) => m.to[0] === 'pat@client.test');
  assert.match(v.text, /No listed firm in Vaughan offers Fractional CFO yet/);
  assert.match(db.tables.leads[0].routing_note, /No match in Vaughan/);
});

await test('no match: owner alert, visitor told it will be reviewed, no firm emailed', async () => {
  const db = fakeDb(SEED);
  const rs = fakeResend();
  const r = await handleLead({ input: human({ servicesNeeded: ['wealth-management'] }), ip: '1.1.1.3', supabase: db, resend: rs, env: ENV_PROD });
  assert.equal(r.body.matched, 0);
  assert.equal(db.tables.lead_deliveries.length, 0);
  assert.equal(rs.sent.length, 2);
  assert.match(rs.sent.find((m) => m.to[0] === 'fahad@findfinancepros.com').subject, /no firm matched/);
  assert.equal(db.tables.leads[0].routing_status, 'no_match');
});

await test('old slug tax-services maps to tax-advisory', async () => {
  assert.deepEqual(normalizeServices(['Tax-Services', 'business-advisory', 'tax-advisory']), ['tax-advisory', 'advisory']);
  const db = fakeDb(SEED);
  const r = await handleLead({ input: human({ servicesNeeded: ['tax-services'] }), ip: '1.1.1.4', supabase: db, resend: fakeResend(), env: ENV_PROD });
  assert.equal(r.body.matched, 1);
  assert.equal(db.tables.lead_deliveries[0].firm_id, 'f2');
});

await test('referring firm goes first even if its services differ', async () => {
  const db = fakeDb(SEED);
  await handleLead({ input: human({ firmSlug: 'gamma' }), ip: '1.1.1.5', supabase: db, resend: fakeResend(), env: ENV_PROD });
  assert.equal(db.tables.lead_deliveries[0].firm_id, 'f3');
  assert.equal(db.tables.lead_deliveries[0].match_scope, 'referring_firm');
  assert.equal(db.tables.lead_deliveries.length, 3);
});

await test('test mode: everything goes to the test inbox, rows marked test, stop links are test links', async () => {
  const db = fakeDb(SEED);
  const rs = fakeResend();
  await handleLead({ input: human(), ip: '1.1.1.6', supabase: db, resend: rs, env: ENV_TEST });
  const recipients = new Set(rs.sent.flatMap((m) => m.to));
  assert.deepEqual([...recipients].sort(), ['fahad@findfinancepros.com', 'owner@test.test']);
  assert.ok(db.tables.lead_deliveries.every((d) => d.status === 'test' && d.recipient_email === 'owner@test.test'));
  assert.equal(db.tables.leads[0].is_test, true);
  const fm = rs.sent.find((m) => m.subject.startsWith('[TEST for'));
  assert.match(fm.text, /https:\/\/ffp-preview\.vercel\.app\/leads\/stop\?f=.*&test=1/);
});

await test('outside production without a test inbox, routing refuses to run', async () => {
  const db = fakeDb(SEED);
  const rs = fakeResend();
  const env = { ...ENV_TEST, LEAD_ROUTING_TEST_TO: '' };
  await handleLead({ input: human(), ip: '1.1.1.7', supabase: db, resend: rs, env });
  assert.equal(db.tables.lead_deliveries.length, 0);
  assert.ok(rs.sent.every((m) => ['fahad@findfinancepros.com', 'pat@client.test'].includes(m.to[0])));
  assert.match(rs.sent[0].subject, /routing is switched off/);
});

await test('switched off: old behaviour, only owner copy and visitor note, original columns only', async () => {
  const db = fakeDb(SEED);
  const rs = fakeResend();
  await handleLead({ input: human(), ip: '1.1.1.8', supabase: db, resend: rs, env: { VERCEL_ENV: 'production' } });
  assert.equal(db.tables.lead_deliveries.length, 0);
  assert.equal(rs.sent.length, 2);
  assert.ok(!('routing_status' in db.tables.leads[0]), 'no new columns written when off');
});

await test('bots: honeypot and too-fast forms are dropped silently', async () => {
  const db = fakeDb(SEED);
  const rs = fakeResend();
  const a = await handleLead({ input: human({ website: 'http://spam' }), ip: '2.2.2.2', supabase: db, resend: rs, env: ENV_PROD });
  const b = await handleLead({ input: human({ elapsedMs: 900 }), ip: '2.2.2.2', supabase: db, resend: rs, env: ENV_PROD });
  assert.equal(a.body.ok, true); assert.equal(b.body.ok, true);
  assert.equal(db.tables.leads.length, 0);
  assert.equal(rs.sent.length, 0);
});

await test('spammy content is held: saved, owner told, no firm or visitor email', async () => {
  const db = fakeDb(SEED);
  const rs = fakeResend();
  await handleLead({ input: human({ message: 'see http://a.x http://b.x http://c.x' }), ip: '3.3.3.3', supabase: db, resend: rs, env: ENV_PROD });
  assert.equal(db.tables.leads[0].routing_status, 'held');
  assert.equal(rs.sent.length, 1);
  assert.match(rs.sent[0].subject, /held for review/);
  // Posted straight to the API without the site form's timing field.
  const db2 = fakeDb(SEED);
  await handleLead({ input: human({ elapsedMs: undefined }), ip: '3.3.3.4', supabase: db2, resend: fakeResend(), env: ENV_PROD });
  assert.equal(db2.tables.leads[0].routing_status, 'held');
});

await test('rate limits: 4th request from one IP in an hour is refused', async () => {
  const db = fakeDb(SEED);
  const rs = fakeResend();
  for (let i = 0; i < 3; i += 1) {
    const r = await handleLead({ input: human({ email: `p${i}@client.test` }), ip: '4.4.4.4', supabase: db, resend: rs, env: ENV_PROD });
    assert.equal(r.status, 200);
  }
  const r4 = await handleLead({ input: human({ email: 'p9@client.test' }), ip: '4.4.4.4', supabase: db, resend: rs, env: ENV_PROD });
  assert.equal(r4.status, 429);
  assert.equal(db.tables.leads.length, 3);
});

await test('repeat request from the same email and city is not sent to firms again', async () => {
  const db = fakeDb(SEED);
  const rs = fakeResend();
  await handleLead({ input: human(), ip: '5.5.5.1', supabase: db, resend: rs, env: ENV_PROD });
  const before = db.tables.lead_deliveries.length;
  await handleLead({ input: human(), ip: '5.5.5.2', supabase: db, resend: rs, env: ENV_PROD });
  assert.equal(db.tables.lead_deliveries.length, before);
  assert.equal(db.tables.leads[1].routing_status, 'duplicate');
});

await test('daily cap holds leads once reached', async () => {
  const db = fakeDb(SEED);
  const env = { ...ENV_PROD, LEAD_ROUTING_DAILY_CAP: '1' };
  await handleLead({ input: human({ email: 'one@client.test' }), ip: '6.6.6.1', supabase: db, resend: fakeResend(), env });
  await handleLead({ input: human({ email: 'two@client.test' }), ip: '6.6.6.2', supabase: db, resend: fakeResend(), env });
  assert.equal(db.tables.leads[1].routing_status, 'held');
  assert.match(db.tables.leads[1].routing_note, /daily cap/);
});

await test('a failed send is recorded and the visitor is only told about firms that got it', async () => {
  const db = fakeDb(SEED);
  const rs = fakeResend({ failFor: ['i@iota.test'] });
  const r = await handleLead({ input: human(), ip: '7.7.7.7', supabase: db, resend: rs, env: ENV_PROD });
  assert.equal(r.body.matched, 2);
  assert.equal(db.tables.lead_deliveries.find((d) => d.firm_id === 'f9').status, 'failed');
  const v = rs.sent.find((m) => m.to[0] === 'pat@client.test');
  assert.ok(!v.text.includes('Iota'));
});

await test('a firm is never emailed twice for the same lead', async () => {
  const db = fakeDb(SEED);
  db.tables.lead_deliveries.push({ lead_id: 'L1', firm_id: 'f9' });
  const res = await db.from('lead_deliveries').insert({ lead_id: 'L1', firm_id: 'f9' }).select('id').single();
  assert.equal(res.error.code, '23505'); // mirrors the unique key in migration 0004
});

await test('rotation: firms that received more leads recently go later', async () => {
  const cityFirms = SEED.firms.filter((f) => ['f1', 'f7', 'f8'].includes(f.id));
  const { picks } = chooseFirms({ services: ['bookkeeping'], cityFirms, recentCounts: { f1: 5, f7: 2 }, max: 1 });
  assert.equal(picks[0].firm.id, 'f8');
});

const PROMO = 'Acme Ledger is a professional accounting firm serving businesses with bookkeeping and tax advisory services.';
const held = async (o, ip) => {
  const db = fakeDb(SEED);
  const rs = fakeResend();
  await handleLead({ input: human(o), ip, supabase: db, resend: rs, env: ENV_PROD });
  return { db, rs, lead: db.tables.leads[0] };
};

await test('a promotion, a missing answer, a firm answer and a listed firm\'s email are all held; no firm hears', async () => {
  const cases = [
    [{ message: PROMO }, /offers finance services/],
    [{ audience: undefined }, /did not say/],
    [{ audience: 'firm' }, /did not say/],
    [{ email: 'partner@alpha.test' }, /listed firm, Alpha Books/],
  ];
  for (const [i, [o, why]] of cases.entries()) {
    const { db, rs, lead } = await held(o, `8.8.8.${i}`);
    assert.equal(lead.routing_status, 'held');
    assert.match(lead.routing_note, why);
    assert.equal(db.tables.lead_deliveries.length, 0);
    assert.equal(rs.sent.length, 1, 'only the owner hears');
    assert.match(rs.sent[0].html, /Review and send to firms/);
    noDash(rs.sent[0].html + rs.sent[0].text);
  }
});

await test('an empty message from a client still goes to firms', async () => {
  const { lead } = await held({ message: '' }, '8.8.9.1');
  assert.equal(lead.routing_status, 'routed');
});

await test('same phone and city, or same text, under another email is not sent twice', async () => {
  for (const second of [{ phone: '+1 (437) 555-0100', message: 'Other words here' }, { message: 'We are a bakery and need monthly books and payroll done.' }]) {
    const db = fakeDb(SEED);
    const first = human({ phone: '4375550100', message: 'We are a bakery and need monthly books and payroll done.' });
    await handleLead({ input: first, ip: '8.8.10.1', supabase: db, resend: fakeResend(), env: ENV_PROD });
    const n = db.tables.lead_deliveries.length;
    await handleLead({ input: human({ email: 'other@client.test', ...second }), ip: '8.8.10.2', supabase: db, resend: fakeResend(), env: ENV_PROD });
    assert.equal(db.tables.leads[1].routing_status, 'duplicate');
    assert.equal(db.tables.lead_deliveries.length, n);
  }
});

await test('release: one press sends a held request, a second press does nothing', async () => {
  const { db, rs, lead } = await held({ message: PROMO, firmSlug: 'gamma' }, '8.8.11.1');
  const link = new URL(rs.sent[0].text.match(/https:\S+\/leads\/release\S+/)[0]);
  const q = Object.fromEntries(link.searchParams);
  assert.ok(verifyReleaseToken(q.l, q.r, q.t, 's3cret'));
  assert.ok(!verifyReleaseToken(q.l, 'alpha', q.t, 's3cret'));
  assert.ok(!verifyReleaseToken('other', q.r, q.t, 's3cret'));
  const rs2 = fakeResend();
  const a = await releaseLead({ leadId: q.l, firmSlug: q.r, supabase: db, resend: rs2, env: ENV_PROD });
  assert.equal(a.outcome, 'routed');
  assert.equal(a.firms.length, 3);
  assert.equal(db.tables.lead_deliveries[0].firm_id, 'f3', 'firm whose page they came from goes first');
  assert.equal(lead.routing_status, 'routed');
  assert.equal(rs2.sent.filter((m) => m.to[0] === 'pat@client.test').length, 1);
  const b = await releaseLead({ leadId: q.l, firmSlug: q.r, supabase: db, resend: rs2, env: ENV_PROD });
  assert.deepEqual(b, { ok: false, reason: 'done' });
  assert.equal(db.tables.lead_deliveries.length, 3);
});

await test('release does nothing while routing is switched off', async () => {
  const { db, lead } = await held({ message: PROMO }, '8.8.12.1');
  const r = await releaseLead({ leadId: lead.id, supabase: db, resend: fakeResend(), env: { VERCEL_ENV: 'production' } });
  assert.equal(r.reason, 'off');
  assert.equal(lead.routing_status, 'held');
});

await test('stop tokens verify only for the right firm', async () => {
  const t = stopToken('f1', 'k');
  assert.ok(verifyStopToken('f1', t, 'k'));
  assert.ok(!verifyStopToken('f2', t, 'k'));
  assert.ok(!verifyStopToken('f1', t, 'other'));
  assert.ok(!verifyStopToken('f1', 'x', 'k'));
});

console.log(`\n${passed} tests passed`);
