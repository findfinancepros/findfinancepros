import { createClient } from '@supabase/supabase-js';
import { Resend } from 'resend';
import { verifyStopToken } from '@/lib/leadRouting/guard';
import { OWNER_EMAIL } from '@/lib/leadRouting/emails';

export const runtime = 'nodejs';

// Stops client requests to one firm. Takes a POST from the confirm page at
// /leads/stop, or a one-click POST from a mail app (RFC 8058,
// List-Unsubscribe-Post). A GET never changes anything, because link
// scanners open links in emails on their own.
export async function POST(request) {
  const url = new URL(request.url);
  let fields = {};
  const type = request.headers.get('content-type') || '';
  if (type.includes('application/x-www-form-urlencoded') || type.includes('multipart/form-data')) {
    const form = await request.formData().catch(() => null);
    if (form) fields = Object.fromEntries(form.entries());
  }
  const firmId = String(fields.f || url.searchParams.get('f') || '');
  const token = String(fields.t || url.searchParams.get('t') || '');
  const isTest = String(fields.test || url.searchParams.get('test') || '') === '1';
  const fromPage = fields.confirm === '1';

  const secret = process.env.LEAD_ROUTING_SECRET || '';
  const back = (q) => Response.redirect(new URL(`/leads/stop?${q}`, url.origin), 303);

  if (!verifyStopToken(firmId, token, secret)) {
    return fromPage ? back('error=1') : new Response('Invalid link', { status: 400 });
  }

  // Test emails carry test=1, so clicking through one never opts a real firm out.
  if (isTest) {
    return fromPage ? back('done=1&test=1') : new Response('Test link: nothing changed');
  }

  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: firm, error } = await supabase
    .from('firms')
    .update({ leads_opt_out: true, leads_opt_out_at: new Date().toISOString() })
    .eq('id', firmId)
    .select('name, slug, email')
    .maybeSingle();
  if (error) {
    console.error('opt-out failed', error);
    return fromPage ? back('error=1') : new Response('Could not save', { status: 500 });
  }

  if (firm && process.env.RESEND_API_KEY) {
    try {
      await new Resend(process.env.RESEND_API_KEY).emails.send({
        from: 'FindFinancePros <noreply@findfinancepros.com>',
        to: OWNER_EMAIL,
        subject: `${firm.name} stopped client requests`,
        text: `${firm.name} (${firm.email}) used the stop link, so it will not receive Get Matched requests. To turn requests back on, set firms.leads_opt_out to false for slug ${firm.slug}.`,
      });
    } catch (err) {
      console.error('opt-out notice failed', err);
    }
  }

  return fromPage ? back('done=1') : new Response('Unsubscribed');
}
