import { createClient } from '@supabase/supabase-js';
import { Resend } from 'resend';
import { verifyReleaseToken } from '@/lib/leadRouting/guard';
import { releaseLead } from '@/lib/leadRouting/route';

export const runtime = 'nodejs';

// Sends a held client request on to firms. Only takes the POST from the
// confirm page at /leads/release: a GET never sends anything, because link
// scanners open links in emails on their own.
export async function POST(request) {
  const url = new URL(request.url);
  const back = (q) => Response.redirect(new URL(`/leads/release?${new URLSearchParams(q)}`, url.origin), 303);
  const form = await request.formData().catch(() => null);
  const leadId = String(form?.get('l') || '');
  const token = String(form?.get('t') || '');
  const firmSlug = String(form?.get('r') || '');

  if (!verifyReleaseToken(leadId, firmSlug, token, process.env.LEAD_ROUTING_SECRET || '')) return back({ error: '1' });
  if (!process.env.RESEND_API_KEY) return back({ error: '1' });

  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  try {
    const res = await releaseLead({
      leadId,
      firmSlug,
      supabase,
      resend: new Resend(process.env.RESEND_API_KEY),
      env: process.env,
    });
    if (!res.ok) return back({ done: res.reason === 'done' ? 'already' : 'off' });
    return back({ done: res.outcome, n: String(res.firms.length) });
  } catch (err) {
    console.error('lead release failed', err);
    return back({ error: '1' });
  }
}
