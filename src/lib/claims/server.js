// Server helpers for firm claims: Supabase clients, the signed-in user, email.
import { client } from '@/lib/sample/client';
import { revalidatePath } from 'next/cache';
import { claimsConfig, isAdminEmail } from './config.js';

export const serviceClient = () => client('service');
export const userClient = () => client('owner', 'u1');

export function json(body, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

/**
 * Read and check the bearer token. Returns { user, token, cfg, admin, service }
 * or a Response to return straight away.
 */
export async function requireUser(request, { admin = false } = {}) {
  const cfg = { ...claimsConfig(), enabled: true };
  if (!cfg.enabled) return { error: json({ ok: false, error: 'Firm sign-in is not open yet.' }, 503) };
  const header = request.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return { error: json({ ok: false, error: 'Please sign in.' }, 401) };
  const service = serviceClient();
  const { data, error } = await service.auth.getUser(token);
  const user = data?.user;
  if (error || !user?.email) return { error: json({ ok: false, error: 'Your sign-in has expired. Please sign in again.' }, 401) };
  const isAdmin = isAdminEmail(user.email, cfg);
  if (admin && !isAdmin) return { error: json({ ok: false, error: 'Not allowed.' }, 403) };
  return { user, email: user.email.toLowerCase(), token, cfg, isAdmin, service };
}

export async function sendEmail() {
  return { ok: true, id: null }; // the sample never sends email
}

export async function logEdit(service, entry) {
  const { error } = await service.from('firm_edit_log').insert({ changes: {}, ...entry });
  if (error) console.error('firm_edit_log insert failed', error);
}

/**
 * Save the listing details that owners cannot write with their own sign-in
 * (SERVER_SAVED in validate.js), after the caller has checked that the
 * signed-in user manages the firm. The values being replaced go into
 * firm_edit_log first: if they can't be kept, nothing is changed.
 */
export async function saveDetails(service, { firm, user, email, values }) {
  const changes = Object.fromEntries(
    Object.entries(values).map(([column, to]) => [column, { from: firm[column] ?? null, to }])
  );
  const { data: entry, error: logError } = await service
    .from('firm_edit_log')
    .insert({
      firm_id: firm.id,
      firm_slug: firm.slug,
      actor_user_id: user.id,
      actor_email: email,
      actor_role: 'owner',
      action: 'edit',
      changes,
    })
    .select('id')
    .single();
  if (logError || !entry) {
    console.error('listing details: old values not kept, nothing saved', logError);
    return false;
  }
  const { data: updated, error } = await service
    .from('firms')
    .update({ ...values, updated_at: new Date().toISOString() })
    .eq('id', firm.id)
    .select('id');
  if (error || !updated?.length) {
    console.error('listing details save failed', error);
    await service.from('firm_edit_log').delete().eq('id', entry.id);
    return false;
  }
  return true;
}

/**
 * Refresh the cached public pages that show this firm: its own page, its city
 * and the first page of each service and industry it lists or used to list.
 * Other lists catch up within the hour.
 */
export function refreshFirmPages(firm, moreServices = [], industries = []) {
  try {
    if (firm?.slug) revalidatePath(`/professional/${firm.slug}`);
    if (firm?.city) revalidatePath(`/city/${firm.city}`);
    for (const s of new Set([...(firm?.services || []), ...moreServices])) {
      revalidatePath(`/service/${s}`);
      if (firm.city) revalidatePath(`/city/${firm.city}/${s}`);
    }
    for (const i of new Set(industries)) revalidatePath(`/industry/${i}`);
  } catch (err) {
    console.warn('revalidate failed', err?.message);
  }
}
