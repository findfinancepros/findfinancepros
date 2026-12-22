import { claimsConfig, mayReceiveCode, CODE_LIMITS } from '@/lib/claims/config';
import { serviceClient, sendEmail, json } from '@/lib/claims/server';
import { codeEmail } from '@/lib/claims/emails';
import { isValidEmail } from '@/lib/leadRouting/match';
import { clientIp, hashIp } from '@/lib/leadRouting/guard';

export const runtime = 'nodejs';

// Sends a one-time sign-in code. Supabase Auth makes the code (admin
// generateLink, which sends nothing itself) and we email it through Resend,
// so no Supabase email settings are needed. The browser then signs in with
// supabase.auth.verifyOtp({ email, token, type: 'email' }).
export async function POST(request) {
  const cfg = claimsConfig();
  if (!cfg.enabled) return json({ ok: false, error: 'Firm sign-in is not open yet.' }, 503);

  const body = await request.json().catch(() => ({}));
  const email = String(body?.email || '').trim().toLowerCase().slice(0, 254);
  if (!isValidEmail(email)) return json({ ok: false, error: 'Please enter a valid email address.' }, 400);
  if (!mayReceiveCode(email, cfg)) {
    return json({ ok: false, error: 'This test site only sends codes to test addresses.' }, 403);
  }

  const service = serviceClient();
  const ipHash = hashIp(clientIp(request), cfg.secret);
  const since = new Date(Date.now() - 3600 * 1000).toISOString();
  const [{ count: byEmail }, { count: byIp }] = await Promise.all([
    service.from('auth_code_requests').select('id', { count: 'exact', head: true }).eq('email', email).gte('created_at', since),
    ipHash
      ? service.from('auth_code_requests').select('id', { count: 'exact', head: true }).eq('ip_hash', ipHash).gte('created_at', since)
      : Promise.resolve({ count: 0 }),
  ]);
  if ((byEmail || 0) >= CODE_LIMITS.perEmailPerHour || (byIp || 0) >= CODE_LIMITS.perIpPerHour) {
    return json({ ok: false, error: 'Too many codes requested. Please wait an hour and try again.' }, 429);
  }
  await service.from('auth_code_requests').insert({ email, ip_hash: ipHash || null });

  let { data, error } = await service.auth.admin.generateLink({ type: 'magiclink', email });
  if (error && /not.?found|no user/i.test(error.message || '')) {
    const created = await service.auth.admin.createUser({ email, email_confirm: true });
    if (created.error && !/already/i.test(created.error.message || '')) {
      console.error('createUser failed', created.error);
      return json({ ok: false, error: 'Could not send a code. Please try again.' }, 500);
    }
    ({ data, error } = await service.auth.admin.generateLink({ type: 'magiclink', email }));
  }
  const code = data?.properties?.email_otp;
  if (error || !code) {
    console.error('generateLink failed', error);
    return json({ ok: false, error: 'Could not send a code. Please try again.' }, 500);
  }

  const sent = await sendEmail({ to: email, ...codeEmail({ code }) });
  if (!sent.ok) {
    console.error('code email failed', sent.error);
    return json({ ok: false, error: 'Could not send the email. Please try again.' }, 502);
  }
  return json({ ok: true });
}
