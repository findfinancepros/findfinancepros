import { requireUser, userClient, sendEmail, saveDetails, refreshFirmPages, json } from '@/lib/claims/server';
import { db } from '@/lib/sample/client';
import { saveState } from '@/lib/sample/state';
import { checkEdits, needsConfirmation, SERVER_SAVED } from '@/lib/claims/validate';
import { changeRequestOwnerEmail } from '@/lib/claims/emails';
import { OWNER_EMAIL } from '@/lib/leadRouting/emails';
import { clean } from '@/lib/leadRouting/guard';

export const runtime = 'nodejs';

const FIRM_COLS =
  'id, slug, name, city, city_label, province, country, description, long_description, services, phone, email, website, logo_url, leads_opt_out, status, claimed_at, plan, ' +
  'contact, title, tagline, min_engagement, service_area, linkedin, team_size, year_founded, free_consultation, languages, certifications, industries, team';
const LEAD_COLS = 'id, name, email, phone, company, message, city, services_needed, is_test, created_at';

async function ownedFirms(uc) {
  const { data: links } = await uc.from('firm_users').select('firm_id, role');
  const ids = (links || []).map((l) => l.firm_id);
  if (!ids.length) return [];
  const { data } = await uc.from('firms').select(FIRM_COLS).in('id', ids).order('name');
  return data || [];
}

// The signed-in owner's firm(s), the requests sent to the selected firm, and
// any changes waiting for review. Reads use the owner's own sign-in, so row
// level security decides what comes back.
export async function GET(request) {
  const auth = await requireUser(request);
  if (auth.error) return auth.error;
  const { token, service, cfg, isAdmin, email } = auth;
  const uc = userClient(token);
  const wanted = new URL(request.url).searchParams.get('firm');

  const firms = await ownedFirms(uc);
  const { data: claims } = await uc
    .from('firm_claims')
    .select('id, status, kind, created_at, review_note, firm:firms(slug, name)')
    .order('created_at', { ascending: false })
    .limit(20);

  const base = { ok: true, email, isAdmin, firms: firms.map((f) => ({ slug: f.slug, name: f.name })), claims: claims || [] };
  if (!firms.length) return json({ ...base, firm: null });

  const firm = firms.find((f) => f.slug === wanted) || firms[0];

  const since = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);
  const [deliveries, direct, changes, log, services, cities, industries, viewDays] = await Promise.all([
    uc
      .from('lead_deliveries')
      .select(`id, status, match_scope, created_at, lead:leads(${LEAD_COLS})`)
      .eq('firm_id', firm.id)
      .order('created_at', { ascending: false })
      .limit(200),
    uc.from('leads').select(LEAD_COLS).eq('firm_id', firm.id).order('created_at', { ascending: false }).limit(200),
    uc
      .from('firm_change_requests')
      .select('id, field, old_value, new_value, status, created_at, review_note')
      .eq('firm_id', firm.id)
      .order('created_at', { ascending: false })
      .limit(20),
    uc
      .from('firm_edit_log')
      .select('id, actor_role, actor_email, action, changes, created_at')
      .eq('firm_id', firm.id)
      .order('created_at', { ascending: false })
      .limit(30),
    service.from('services').select('slug, label').order('label'),
    service.from('cities').select('slug, label, province, country').order('label'),
    service.from('industries').select('slug, label').order('label'),
    uc.from('firm_view_days').select('views').eq('firm_id', firm.id).gte('day', since),
  ]);
  // null until the view table exists, so the dashboard leaves the line out.
  const views30 = viewDays.error ? null : (viewDays.data || []).reduce((sum, d) => sum + d.views, 0);

  // Test rows from lead routing trials show only on preview sites.
  const showTest = !cfg.isProd;
  const seen = new Set();
  const leads = [];
  for (const d of deliveries.data || []) {
    if (!d.lead || seen.has(d.lead.id)) continue;
    if ((d.status === 'test' || d.lead.is_test) && !showTest) continue;
    if (d.status === 'failed' || d.status === 'pending') continue;
    seen.add(d.lead.id);
    leads.push({ ...d.lead, source: 'get_matched', test: d.status === 'test' || d.lead.is_test, sent_at: d.created_at });
  }
  for (const l of direct.data || []) {
    if (seen.has(l.id) || (l.is_test && !showTest)) continue;
    seen.add(l.id);
    leads.push({ ...l, source: 'introduction', test: l.is_test, sent_at: l.created_at });
  }
  leads.sort((a, b) => String(b.sent_at).localeCompare(String(a.sent_at)));

  return json({
    ...base,
    firm,
    leads,
    views30,
    changes: changes.data || [],
    log: log.data || [],
    services: services.data || [],
    cities: cities.data || [],
    industries: industries.data || [],
  });
}

// Save the owner's edits. Everything the page shows goes live at once, apart
// from the firm's name and city, which wait for review.
export async function PATCH(request) {
  const auth = await requireUser(request);
  if (auth.error) return auth.error;
  const { user, email, token, service, cfg } = auth;
  const uc = userClient(token);

  const body = await request.json().catch(() => ({}));
  const slug = clean(body?.firmSlug, 160);
  const { data: firm } = await uc.from('firms').select(FIRM_COLS).eq('slug', slug).maybeSingle();
  const { data: link } = firm
    ? await uc.from('firm_users').select('firm_id').eq('firm_id', firm.id).maybeSingle()
    : { data: null };
  if (!firm || !link) return json({ ok: false, error: 'You do not manage this listing.' }, 403);

  const [{ data: svc }, { data: cityRows }, { data: ind }] = await Promise.all([
    service.from('services').select('slug'),
    service.from('cities').select('slug, label, province'),
    service.from('industries').select('slug'),
  ]);
  const { live, pending, errors } = checkEdits(body?.changes || {}, firm, {
    serviceSlugs: (svc || []).map((s) => s.slug),
    citySlugs: (cityRows || []).map((c) => c.slug),
    industrySlugs: (ind || []).map((i) => i.slug),
  });
  if (errors.length) return json({ ok: false, error: errors.join(' ') }, 400);
  if (needsConfirmation(live, pending) && body?.confirm !== true) {
    return json({ ok: false, error: 'Please confirm that the details are accurate.' }, 400);
  }

  const pick = (server) => Object.fromEntries(Object.entries(live).filter(([k]) => SERVER_SAVED.includes(k) === server));
  const details = pick(true);
  const columns = pick(false);
  if (Object.keys(details).length && !(await saveDetails(service, { firm, user, email, values: details }))) {
    return json({ ok: false, error: 'Could not save your changes. Please try again.' }, 500);
  }
  if (Object.keys(columns).length) {
    const { data: updated, error } = await uc
      .from('firms')
      .update({ ...columns, updated_at: new Date().toISOString() })
      .eq('id', firm.id)
      .select('id');
    if (error || !updated?.length) {
      console.error('owner update failed', error);
      return json({ ok: false, error: 'Could not save your changes. Please try again.' }, 500);
    }
  }

  if (pending.length) {
    const cityLabel = (slugValue) => {
      const c = (cityRows || []).find((r) => r.slug === slugValue);
      return c ? `${c.label}, ${c.province}` : slugValue;
    };
    for (const r of pending) {
      await service
        .from('firm_change_requests')
        .update({ status: 'replaced', reviewed_at: new Date().toISOString(), reviewed_by: 'system' })
        .eq('firm_id', firm.id)
        .eq('field', r.field)
        .eq('status', 'pending');
      const { error } = await service
        .from('firm_change_requests')
        .insert({ firm_id: firm.id, user_id: user.id, email, ...r });
      if (error) {
        console.error('change request insert failed', error);
        return json({ ok: false, error: 'Could not save your name or city change. Please try again.' }, 500);
      }
      await service.from('firm_edit_log').insert({
        firm_id: firm.id,
        firm_slug: firm.slug,
        actor_user_id: user.id,
        actor_email: email,
        actor_role: 'owner',
        action: 'change_requested',
        changes: { [r.field]: { from: r.old_value, to: r.new_value } },
      });
    }
    const shown = pending.map((r) =>
      r.field === 'city' ? { ...r, old_value: cityLabel(r.old_value), new_label: cityLabel(r.new_value) } : r
    );
    await sendEmail({
      to: OWNER_EMAIL,
      replyTo: email,
      ...changeRequestOwnerEmail({ firm, requests: shown, adminUrl: `${cfg.baseUrl}/admin`, actorEmail: email }),
    });
  }

  await saveState(db);
  if (Object.keys(live).length) {
    refreshFirmPages(firm, live.services, live.industries ? [...live.industries, ...(firm.industries || [])] : []);
  }
  return json({ ok: true, saved: Object.keys(live), pending: pending.map((r) => r.field) });
}
