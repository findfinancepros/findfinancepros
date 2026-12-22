// Lead routing: save a Get Matched request, pick matching firms, email them,
// confirm to the visitor and copy the site owner.
//
// Switches (Vercel environment variables):
//   LEAD_ROUTING_ENABLED   "true" turns routing on. Anything else keeps the old
//                          behaviour: save the lead, email only the owner.
//   LEAD_ROUTING_SECRET    required for routing; signs the "stop sending me
//                          requests" links and salts IP hashes.
//   LEAD_ROUTING_TEST_TO   when set, every firm and visitor email goes to this
//                          address instead, and rows are marked as tests.
//                          Outside production, routing refuses to run without it.
//   LEAD_ROUTING_MAX_FIRMS default 3 (max 5).
//   LEAD_ROUTING_DAILY_CAP default 30 routed leads per 24 hours; past that,
//                          leads are held for a manual look.
import { chooseFirms, normalizeCity, normalizeServices, isValidEmail, isPriorityFirm, ROTATION_WINDOW_DAYS } from './match.js';
import { LIMITS, clean, botCheck, holdReason, hashIp, stopToken } from './guard.js';
import { firmEmail, visitorEmail, ownerEmail, serviceLabels, OWNER_EMAIL, SITE_URL } from './emails.js';

const FROM = 'FindFinancePros <noreply@findfinancepros.com>';
const FIRM_FIELDS =
  'id, slug, name, email, city, city_label, province, country, services, plan, priority_score, status, leads_opt_out, claimed';

export function routingConfig(env) {
  const enabled = env.LEAD_ROUTING_ENABLED === 'true';
  const testTo = isValidEmail(env.LEAD_ROUTING_TEST_TO || '') ? env.LEAD_ROUTING_TEST_TO.trim() : null;
  const secret = env.LEAD_ROUTING_SECRET || '';
  const isProd = env.VERCEL_ENV === 'production';
  let blocked = null;
  if (enabled && !secret) blocked = 'LEAD_ROUTING_SECRET is not set';
  else if (enabled && !isProd && !testTo) blocked = 'not production and LEAD_ROUTING_TEST_TO is not set';
  const baseUrl =
    env.LEAD_ROUTING_BASE_URL ||
    (isProd ? SITE_URL : env.VERCEL_URL ? `https://${env.VERCEL_URL}` : SITE_URL);
  return {
    enabled,
    canRoute: enabled && !blocked,
    blocked,
    testTo,
    secret,
    baseUrl: baseUrl.replace(/\/$/, ''),
    maxFirms: Math.min(Math.max(parseInt(env.LEAD_ROUTING_MAX_FIRMS || '3', 10) || 3, 1), 5),
    dailyCap: Math.max(parseInt(env.LEAD_ROUTING_DAILY_CAP || '30', 10) || 30, 1),
  };
}

function hoursAgo(h) {
  return new Date(Date.now() - h * 3600 * 1000).toISOString();
}

async function countLeads(supabase, apply) {
  const q = apply(supabase.from('leads').select('id', { count: 'exact', head: true }));
  const { count, error } = await q;
  if (error) throw error;
  return count || 0;
}

/** Resend's SDK returns { data, error } and can also throw. Normalize both. */
async function send(resend, message) {
  try {
    const res = await resend.emails.send(message);
    if (res && res.error) return { ok: false, error: res.error.message || String(res.error) };
    return { ok: true, id: res?.data?.id || null };
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  }
}

/**
 * @returns {Promise<{status:number, body:object}>}
 */
export async function handleLead({ input, ip, supabase, resend, env }) {
  const cfg = routingConfig(env);
  const M = LIMITS.maxField;

  const lead = {
    name: clean(input.name, M.name),
    email: clean(input.email, M.email).toLowerCase(),
    phone: clean(input.phone, M.phone),
    company: clean(input.company, M.company),
    message: clean(input.message, M.message),
    city: normalizeCity(input.city),
    services: normalizeServices(input.servicesNeeded).slice(0, LIMITS.maxServices),
    firmSlug: clean(input.firmSlug, 120),
  };
  const elapsedMs = typeof input.elapsedMs === 'number' ? input.elapsedMs : undefined;

  if (!isValidEmail(lead.email)) {
    return { status: 400, body: { ok: false, error: 'Please enter a valid email address.' } };
  }

  // Silent drop for obvious bots: nothing saved, nothing sent.
  const bot = botCheck({ honeypot: input.website, elapsedMs });
  if (bot) {
    console.warn('lead dropped:', bot);
    return { status: 200, body: { ok: true } };
  }

  // Services table labels for nicer emails (cheap, 17 rows).
  const { data: serviceRows } = await supabase.from('services').select('slug, label');
  const labelBySlug = Object.fromEntries((serviceRows || []).map((s) => [s.slug, s.label]));
  const labels = serviceLabels(lead.services, labelBySlug);

  const { data: cityRow } = lead.city
    ? await supabase.from('cities').select('slug, label, province, country').eq('slug', lead.city).maybeSingle()
    : { data: null };
  const view = {
    ...lead,
    cityLabel: cityRow?.label || (input.city ? clean(input.city, M.city) : ''),
    provinceLabel: cityRow?.province || '',
  };

  // -------------------------------------------------------------------------
  // Routing off: same as before this change (owner copy + visitor note).
  // -------------------------------------------------------------------------
  if (!cfg.canRoute) {
    const { error } = await supabase.from('leads').insert({
      name: lead.name || null,
      email: lead.email,
      phone: lead.phone || null,
      company: lead.company || null,
      message: lead.message || null,
      firm_id: null,
      city: lead.city || null,
      services_needed: lead.services,
    });
    if (error) {
      console.error('Failed to insert lead', error);
      return { status: 500, body: { ok: false, error: 'Could not save your request. Please try again.' } };
    }
    if (cfg.blocked) console.warn('lead routing on but blocked:', cfg.blocked);
    if (resend) {
      const owner = ownerEmail({ lead: view, labels, outcome: 'disabled', note: cfg.blocked || '' });
      const visitor = visitorEmail({ lead: view, labels, picks: [], scope: 'none' });
      await Promise.all([
        send(resend, { from: FROM, to: OWNER_EMAIL, replyTo: lead.email, ...owner }),
        send(resend, { from: FROM, to: lead.email, replyTo: OWNER_EMAIL, ...visitor }),
      ]);
    }
    return { status: 200, body: { ok: true, matched: 0 } };
  }

  // -------------------------------------------------------------------------
  // Routing on.
  // -------------------------------------------------------------------------
  const ipHash = hashIp(ip, cfg.secret);
  const isTest = Boolean(cfg.testTo);

  // Rate limits. Over the limit: refuse, save nothing, send nothing.
  if (ipHash) {
    const [hour, day] = await Promise.all([
      countLeads(supabase, (q) => q.eq('ip_hash', ipHash).gte('created_at', hoursAgo(1))),
      countLeads(supabase, (q) => q.eq('ip_hash', ipHash).gte('created_at', hoursAgo(24))),
    ]);
    if (hour >= LIMITS.perIpPerHour || day >= LIMITS.perIpPerDay) {
      return { status: 429, body: { ok: false, error: 'Too many requests from your connection. Please try again later.' } };
    }
  }
  const byEmail = await countLeads(supabase, (q) => q.eq('email', lead.email).gte('created_at', hoursAgo(24)));
  if (byEmail >= LIMITS.perEmailPerDay) {
    return { status: 429, body: { ok: false, error: 'We already have several requests from this email today. We will be in touch.' } };
  }

  let outcome = null;
  let note = '';

  const hold = holdReason({ name: lead.name, company: lead.company, message: lead.message, elapsedMs });
  if (hold) {
    outcome = 'held';
    note = `Held: ${hold}`;
  }

  if (!outcome && lead.city) {
    const dup = await countLeads(supabase, (q) =>
      q
        .eq('email', lead.email)
        .eq('city', lead.city)
        .eq('routing_status', 'routed')
        .eq('is_test', isTest)
        .gte('created_at', hoursAgo(LIMITS.duplicateWindowHours))
    );
    if (dup > 0) {
      outcome = 'duplicate';
      note = 'Same email and city were routed in the last 24 hours';
    }
  }

  if (!outcome) {
    const routedToday = await countLeads(supabase, (q) =>
      q.eq('routing_status', 'routed').eq('is_test', false).gte('created_at', hoursAgo(24))
    );
    if (!isTest && routedToday >= cfg.dailyCap) {
      outcome = 'held';
      note = `Held: daily cap of ${cfg.dailyCap} routed leads reached`;
    }
  }

  const { data: inserted, error: insertError } = await supabase
    .from('leads')
    .insert({
      name: lead.name || null,
      email: lead.email,
      phone: lead.phone || null,
      company: lead.company || null,
      message: lead.message || null,
      firm_id: null,
      city: lead.city || null,
      services_needed: lead.services,
      routing_status: outcome || 'processing',
      routing_note: note || null,
      ip_hash: ipHash,
      is_test: isTest,
    })
    .select('id')
    .single();
  if (insertError) {
    console.error('Failed to insert lead', insertError);
    return { status: 500, body: { ok: false, error: 'Could not save your request. Please try again.' } };
  }
  const leadId = inserted.id;

  const deliveries = [];
  let picks = [];
  let scope = 'none';

  if (!outcome) {
    // Candidate firms.
    const firmQuery = () =>
      supabase.from('firms').select(FIRM_FIELDS).eq('status', 'active').eq('leads_opt_out', false).not('email', 'is', null);

    const [cityRes, refRes] = await Promise.all([
      lead.city ? firmQuery().eq('city', lead.city) : Promise.resolve({ data: [] }),
      lead.firmSlug ? supabase.from('firms').select(FIRM_FIELDS).eq('slug', lead.firmSlug).maybeSingle() : Promise.resolve({ data: null }),
    ]);
    const cityFirms = cityRes.data || [];
    const referringFirm = refRes.data || null;

    // Only fetch the province when the city has no matching firm.
    const quick = chooseFirms({ services: lead.services, cityFirms, max: cfg.maxFirms });
    let provinceFirms = [];
    if (!quick.picks.length && cityRow) {
      const { data } = await firmQuery().eq('province', cityRow.province).eq('country', cityRow.country).neq('city', lead.city);
      provinceFirms = data || [];
    }

    const ids = [...cityFirms, ...provinceFirms].map((f) => f.id);
    const recentCounts = {};
    if (ids.length) {
      const { data: recent } = await supabase
        .from('lead_deliveries')
        .select('firm_id')
        .in('firm_id', ids)
        .eq('status', 'sent')
        .gte('created_at', hoursAgo(ROTATION_WINDOW_DAYS * 24));
      for (const r of recent || []) recentCounts[r.firm_id] = (recentCounts[r.firm_id] || 0) + 1;
    }

    const choice = chooseFirms({
      services: lead.services,
      cityFirms,
      provinceFirms,
      referringFirm,
      recentCounts,
      seed: leadId,
      max: cfg.maxFirms,
      cityLabel: view.cityLabel,
      provinceLabel: view.provinceLabel,
    });
    picks = choice.picks;
    scope = choice.scope;
    note = choice.note;

    // Send to each firm. The delivery row is written first; the unique
    // (lead_id, firm_id) key means a retry can never email a firm twice.
    let rank = 0;
    for (const pick of picks) {
      rank += 1;
      const { firm } = pick;
      const to = cfg.testTo || firm.email.trim();
      const { data: row, error: rowError } = await supabase
        .from('lead_deliveries')
        .insert({
          lead_id: leadId,
          firm_id: firm.id,
          firm_name: firm.name,
          recipient_email: to,
          match_scope: pick.scope,
          rank,
          status: 'pending',
          visibility: 'full',
        })
        .select('id')
        .single();
      const d = { name: firm.name, slug: firm.slug, email: firm.email, scope: pick.scope, priority: isPriorityFirm(firm) };
      if (rowError) {
        d.status = rowError.code === '23505' ? 'skipped (already sent)' : 'not sent';
        d.error = rowError.code === '23505' ? '' : rowError.message;
        deliveries.push(d);
        continue;
      }

      const token = stopToken(firm.id, cfg.secret);
      const q = `f=${encodeURIComponent(firm.id)}&t=${token}${isTest ? '&test=1' : ''}`;
      const stopUrl = `${cfg.baseUrl}/leads/stop?${q}`;
      const oneClick = `${cfg.baseUrl}/api/leads/stop?${q}`;
      // Claim link only once claims are switched on (CLAIMS_ENABLED).
      const claimsOn = env.CLAIMS_ENABLED === 'true';
      const claimUrl = claimsOn && !firm.claimed ? `${cfg.baseUrl}/claim/${encodeURIComponent(firm.slug)}` : null;
      const dashboardUrl = claimsOn && firm.claimed ? `${cfg.baseUrl}/dashboard` : null;
      const msg = firmEmail({ lead: view, firm, labels, scope: pick.scope, stopUrl, claimUrl, dashboardUrl });
      const result = await send(resend, {
        from: FROM,
        to,
        replyTo: lead.email,
        subject: isTest ? `[TEST for ${firm.email}] ${msg.subject}` : msg.subject,
        html: msg.html,
        text: msg.text,
        headers: {
          'List-Unsubscribe': `<${oneClick}>, <mailto:${OWNER_EMAIL}?subject=Stop%20client%20requests%20${encodeURIComponent(firm.slug)}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
      });
      const status = result.ok ? (isTest ? 'test' : 'sent') : 'failed';
      await supabase
        .from('lead_deliveries')
        .update({ status, resend_id: result.id || null, error: result.ok ? null : result.error, sent_at: result.ok ? new Date().toISOString() : null })
        .eq('id', row.id);
      d.status = status;
      d.error = result.ok ? '' : result.error;
      deliveries.push(d);
    }

    const delivered = deliveries.filter((d) => d.status === 'sent' || d.status === 'test');
    if (!picks.length) outcome = 'no_match';
    else if (!delivered.length) {
      outcome = 'no_match';
      note = `${note}. Every send failed, so treat it as unrouted.`;
    } else outcome = 'routed';
    // The visitor hears only about firms that actually got the email.
    picks = picks.filter((p) => delivered.some((d) => d.slug === p.firm.slug));

    await supabase
      .from('leads')
      .update({
        routing_status: outcome,
        routing_note: note,
        routed_at: outcome === 'routed' ? new Date().toISOString() : null,
      })
      .eq('id', leadId);
  }

  // Visitor confirmation: skipped for held and repeat requests, so the form
  // can't be used to send email to strangers.
  if (outcome === 'routed' || outcome === 'no_match') {
    const v = visitorEmail({ lead: view, labels, picks, scope });
    await send(resend, {
      from: FROM,
      to: cfg.testTo || lead.email,
      replyTo: OWNER_EMAIL,
      subject: isTest ? `[TEST for ${lead.email}] ${v.subject}` : v.subject,
      html: v.html,
      text: v.text,
    });
  }

  const o = ownerEmail({ lead: view, labels, outcome, note, deliveries, testTo: cfg.testTo });
  await send(resend, { from: FROM, to: OWNER_EMAIL, replyTo: lead.email, ...o });

  return { status: 200, body: { ok: true, matched: outcome === 'routed' ? picks.length : 0 } };
}
