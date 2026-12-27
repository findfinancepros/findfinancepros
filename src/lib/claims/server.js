// Server helpers for firm claims: Supabase clients, the signed-in user, email.
import { createClient } from '@supabase/supabase-js';
import { Resend } from 'resend';
import { revalidatePath } from 'next/cache';
import { claimsConfig, isAdminEmail } from './config.js';
import { FROM } from './emails.js';

const NO_SESSION = { auth: { persistSession: false, autoRefreshToken: false } };

export function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase service credentials are not set');
  return createClient(url, key, NO_SESSION);
}

/** A client that acts as the signed-in user, so row level security applies. */
export function userClient(token) {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    ...NO_SESSION,
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
}

export function json(body, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

/**
 * Read and check the bearer token. Returns { user, token, cfg, admin, service }
 * or a Response to return straight away.
 */
export async function requireUser(request, { admin = false } = {}) {
  const cfg = claimsConfig();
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

let resendClient;
export async function sendEmail(message) {
  if (!process.env.RESEND_API_KEY) {
    console.warn('RESEND_API_KEY not set, email not sent:', message.subject);
    return { ok: false, error: 'RESEND_API_KEY not set' };
  }
  resendClient ||= new Resend(process.env.RESEND_API_KEY);
  try {
    const res = await resendClient.emails.send({ from: FROM, ...message });
    if (res?.error) return { ok: false, error: res.error.message || String(res.error) };
    return { ok: true, id: res?.data?.id || null };
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  }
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
