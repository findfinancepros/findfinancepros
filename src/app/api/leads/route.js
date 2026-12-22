import { createClient } from '@supabase/supabase-js';
import { Resend } from 'resend';
import { handleLead } from '@/lib/leadRouting/route';
import { clientIp } from '@/lib/leadRouting/guard';

export const runtime = 'nodejs';

// Get Matched form. Saves the request and, when lead routing is switched on,
// sends it to up to 3 matching firms. See src/lib/leadRouting/route.js.
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    return Response.json({ ok: false, error: 'Server is not configured for lead capture' }, { status: 500 });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
  if (!resend) console.warn('RESEND_API_KEY not set, skipping lead emails');

  try {
    const { status, body: out } = await handleLead({
      input: body || {},
      ip: clientIp(request),
      supabase,
      resend: resend || { emails: { send: async () => ({ data: null, error: { message: 'RESEND_API_KEY not set' } }) } },
      env: process.env,
    });
    return Response.json(out, { status });
  } catch (err) {
    console.error('Lead handling failed', err);
    return Response.json({ ok: false, error: 'Could not save your request. Please try again.' }, { status: 500 });
  }
}
