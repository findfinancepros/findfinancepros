import { requireUser, sendEmail, logEdit, refreshFirmPages, json } from '@/lib/claims/server';
import { claimResultEmail, accessRemovedEmail, changeResultEmail } from '@/lib/claims/emails';
import { OWNER_EMAIL } from '@/lib/leadRouting/emails';
import { clean } from '@/lib/leadRouting/guard';

export const runtime = 'nodejs';

const FIRM_MINI = 'id, slug, name, city, city_label, province, website, email, services, long_description, logo_url, contact, industries, languages';

// Site owner's queue: claims, disputes, name and city changes, and the log.
export async function GET(request) {
  const auth = await requireUser(request, { admin: true });
  if (auth.error) return auth.error;
  const { service } = auth;

  const [pendingClaims, recentClaims, changes, log, owners] = await Promise.all([
    service
      .from('firm_claims')
      .select(`*, firm:firms(${FIRM_MINI})`)
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .limit(200),
    service
      .from('firm_claims')
      .select(`id, status, kind, method, email, reviewed_by, reviewed_at, review_note, created_at, firm:firms(slug, name)`)
      .neq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(30),
    service
      .from('firm_change_requests')
      .select(`*, firm:firms(${FIRM_MINI})`)
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .limit(200),
    service.from('firm_edit_log').select('*').order('created_at', { ascending: false }).limit(200),
    service.from('firm_users').select('firm_id, email, created_at, firm:firms(slug, name, city_label, province)').order('created_at', { ascending: false }),
  ]);

  const ownerByFirm = Object.fromEntries((owners.data || []).map((o) => [o.firm_id, o.email]));
  const { data: cities } = await service.from('cities').select('slug, label, province');
  const cityLabel = Object.fromEntries((cities || []).map((c) => [c.slug, `${c.label}, ${c.province}`]));

  return json({
    ok: true,
    pendingClaims: (pendingClaims.data || []).map((c) => ({ ...c, current_owner: ownerByFirm[c.firm_id] || null })),
    recentClaims: recentClaims.data || [],
    changes: (changes.data || []).map((c) => ({
      ...c,
      old_label: c.field === 'city' ? cityLabel[c.old_value] || c.old_value : c.old_value,
      new_label: c.field === 'city' ? cityLabel[c.new_value] || c.new_value : c.new_value,
    })),
    log: log.data || [],
    owners: owners.data || [],
  });
}

async function removeOwner(service, firm, adminEmail, why) {
  const { data: old } = await service.from('firm_users').select('user_id, email').eq('firm_id', firm.id).maybeSingle();
  if (!old) return null;
  await service.from('firm_users').delete().eq('firm_id', firm.id);
  await logEdit(service, {
    firm_id: firm.id,
    firm_slug: firm.slug,
    actor_email: adminEmail,
    actor_role: 'admin',
    action: 'owner_removed',
    changes: { owner: { from: old.email, to: null }, reason: why || null },
  });
  await sendEmail({ to: old.email, ...accessRemovedEmail({ firm }) });
  return old;
}

export async function POST(request) {
  const auth = await requireUser(request, { admin: true });
  if (auth.error) return auth.error;
  const { service, email: adminEmail, cfg } = auth;
  const body = await request.json().catch(() => ({}));
  const action = String(body?.action || '');
  const id = String(body?.id || '');
  const note = clean(body?.note, 1000) || null;
  const now = new Date().toISOString();
  const dashboardUrl = `${cfg.baseUrl}/dashboard`;

  if (action === 'approve_claim' || action === 'reject_claim') {
    const { data: claim } = await service.from('firm_claims').select('*').eq('id', id).maybeSingle();
    if (!claim || claim.status !== 'pending') return json({ ok: false, error: 'This claim is no longer waiting.' }, 409);
    const { data: firm } = await service.from('firms').select(FIRM_MINI).eq('id', claim.firm_id).maybeSingle();
    if (!firm) return json({ ok: false, error: 'The listing no longer exists.' }, 404);

    if (action === 'reject_claim') {
      await service
        .from('firm_claims')
        .update({ status: 'rejected', reviewed_by: adminEmail, reviewed_at: now, review_note: note })
        .eq('id', id);
      await logEdit(service, {
        firm_id: firm.id,
        firm_slug: firm.slug,
        actor_email: adminEmail,
        actor_role: 'admin',
        action: 'claim_rejected',
        changes: { claimant: claim.email, note },
      });
      await sendEmail({ to: claim.email, ...claimResultEmail({ firm, status: 'rejected', note, dashboardUrl }) });
      return json({ ok: true });
    }

    if (!claim.user_id) return json({ ok: false, error: 'The claimant no longer has an account.' }, 409);
    await removeOwner(service, firm, adminEmail, `Claim approved for ${claim.email}`);
    const { error: linkError } = await service
      .from('firm_users')
      .insert({ firm_id: firm.id, user_id: claim.user_id, email: claim.email });
    if (linkError) {
      console.error('firm_users insert failed', linkError);
      return json({ ok: false, error: 'Could not link the claimant to the listing.' }, 500);
    }
    await service.from('firms').update({ claimed: true, claimed_by_email: claim.email, claimed_at: now }).eq('id', firm.id);
    await service
      .from('firm_claims')
      .update({ status: 'approved', reviewed_by: adminEmail, reviewed_at: now, review_note: note })
      .eq('id', id);
    await logEdit(service, {
      firm_id: firm.id,
      firm_slug: firm.slug,
      actor_email: adminEmail,
      actor_role: 'admin',
      action: 'claim_approved',
      changes: { owner: { from: null, to: claim.email }, kind: claim.kind, note },
    });
    await sendEmail({ to: claim.email, replyTo: OWNER_EMAIL, ...claimResultEmail({ firm, status: 'approved', firmUrl: `${cfg.baseUrl}/professional/${firm.slug}`, dashboardUrl }) });
    refreshFirmPages(firm);
    return json({ ok: true });
  }

  if (action === 'approve_change' || action === 'reject_change') {
    const { data: req } = await service.from('firm_change_requests').select('*').eq('id', id).maybeSingle();
    if (!req || req.status !== 'pending') return json({ ok: false, error: 'This change is no longer waiting.' }, 409);
    const { data: firm } = await service.from('firms').select(FIRM_MINI).eq('id', req.firm_id).maybeSingle();
    if (!firm) return json({ ok: false, error: 'The listing no longer exists.' }, 404);
    const approved = action === 'approve_change';

    if (approved) {
      let update;
      if (req.field === 'name') update = { name: req.new_value };
      else {
        const { data: c } = await service.from('cities').select('slug, label, province, country').eq('slug', req.new_value).maybeSingle();
        if (!c) return json({ ok: false, error: 'That city is not in the directory.' }, 400);
        update = { city: c.slug, city_label: c.label, province: c.province, country: c.country };
      }
      const { error } = await service.from('firms').update({ ...update, updated_at: now }).eq('id', firm.id);
      if (error) {
        console.error('change apply failed', error);
        return json({ ok: false, error: 'Could not apply the change.' }, 500);
      }
    }
    await service
      .from('firm_change_requests')
      .update({ status: approved ? 'approved' : 'rejected', reviewed_by: adminEmail, reviewed_at: now, review_note: note })
      .eq('id', id);
    await logEdit(service, {
      firm_id: firm.id,
      firm_slug: firm.slug,
      actor_email: adminEmail,
      actor_role: 'admin',
      action: approved ? 'change_approved' : 'change_rejected',
      changes: { [req.field]: { from: req.old_value, to: req.new_value }, note },
    });
    const owner = await service.from('firm_users').select('email').eq('firm_id', firm.id).maybeSingle();
    const to = owner.data?.email || req.email;
    await sendEmail({ to, ...changeResultEmail({ firm, request: req, approved, note, dashboardUrl }) });
    refreshFirmPages(firm);
    if (approved && req.field === 'city') refreshFirmPages({ city: req.new_value, services: firm.services });
    return json({ ok: true });
  }

  if (action === 'remove_owner') {
    const { data: firm } = await service.from('firms').select(FIRM_MINI).eq('id', id).maybeSingle();
    if (!firm) return json({ ok: false, error: 'The listing no longer exists.' }, 404);
    const old = await removeOwner(service, firm, adminEmail, note);
    if (!old) return json({ ok: false, error: 'This listing has no owner.' }, 409);
    await service.from('firms').update({ claimed: false, claimed_by_email: null, claimed_at: null }).eq('id', firm.id);
    refreshFirmPages(firm);
    return json({ ok: true });
  }

  return json({ ok: false, error: 'Unknown action.' }, 400);
}
