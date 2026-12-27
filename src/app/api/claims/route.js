import { requireUser, sendEmail, logEdit, refreshFirmPages, json } from '@/lib/claims/server';
import { decideClaim } from '@/lib/claims/decide';
import { claimOwnerEmail, claimResultEmail } from '@/lib/claims/emails';
import { OWNER_EMAIL } from '@/lib/leadRouting/emails';
import { clean } from '@/lib/leadRouting/guard';

export const runtime = 'nodejs';

const FIRM_COLS = 'id, slug, name, website, email, city, city_label, province, status, long_description, logo_url, contact, industries, languages';

// Claim a listing. The caller is signed in, so their email is proven.
// Email on the firm's own website domain: approved at once. Anything else,
// or a listing someone already claimed: waits for the site owner's review.
export async function POST(request) {
  const auth = await requireUser(request);
  if (auth.error) return auth.error;
  const { user, email, service, cfg } = auth;

  const body = await request.json().catch(() => ({}));
  const slug = clean(body?.firmSlug, 160);
  const claimantName = clean(body?.claimantName, 120);
  const claimantRole = clean(body?.claimantRole, 120);
  const message = clean(body?.message, 1000);
  if (body?.confirm !== true) {
    return json({ ok: false, error: 'Please confirm that you are authorized to act for this firm.' }, 400);
  }
  if (claimantName.length < 2 || claimantRole.length < 2) {
    return json({ ok: false, error: 'Please enter your name and your role at the firm.' }, 400);
  }

  const { data: firm } = await service.from('firms').select(FIRM_COLS).eq('slug', slug).maybeSingle();
  if (!firm || firm.status !== 'active') return json({ ok: false, error: 'We could not find that listing.' }, 404);

  const { data: owner } = await service.from('firm_users').select('user_id, email').eq('firm_id', firm.id).maybeSingle();
  const { data: openClaim } = await service
    .from('firm_claims')
    .select('id')
    .eq('firm_id', firm.id)
    .eq('user_id', user.id)
    .eq('status', 'pending')
    .maybeSingle();
  if (openClaim) return json({ ok: true, status: 'pending', already: true });

  const d = decideClaim({ firm, email, owner, userId: user.id });
  if (d.outcome === 'already_yours') return json({ ok: true, status: 'approved', already: true });

  const now = new Date().toISOString();
  const claim = {
    firm_id: firm.id,
    user_id: user.id,
    email,
    kind: d.kind,
    method: d.method,
    status: 'pending',
    reason: d.reason || null,
    email_domain: d.emailDomain,
    website_domain: d.websiteDomain,
    matches_listed_email: d.matchesListedEmail,
    claimant_name: claimantName,
    claimant_role: claimantRole,
    message: message || null,
    accuracy_confirmed_at: now,
  };

  if (d.outcome === 'approved') {
    const { error: linkError } = await service.from('firm_users').insert({ firm_id: firm.id, user_id: user.id, email });
    if (linkError) {
      // Someone else claimed it a moment ago: treat as a dispute.
      claim.kind = 'dispute';
      claim.reason = 'Another person claimed this listing at the same time.';
    } else {
      claim.status = 'approved';
      claim.reviewed_by = 'system';
      claim.reviewed_at = now;
      await service.from('firms').update({ claimed: true, claimed_by_email: email, claimed_at: now }).eq('id', firm.id);
    }
  }

  const { data: saved, error } = await service.from('firm_claims').insert(claim).select('*').single();
  if (error) {
    console.error('claim insert failed', error);
    return json({ ok: false, error: 'Could not save your claim. Please try again.' }, 500);
  }

  await logEdit(service, {
    firm_id: firm.id,
    firm_slug: firm.slug,
    actor_user_id: user.id,
    actor_email: email,
    actor_role: saved.status === 'approved' ? 'system' : 'owner',
    action: saved.status === 'approved' ? 'claim_approved' : saved.kind === 'dispute' ? 'dispute_opened' : 'claim_submitted',
    changes: { method: saved.method, claimant: { name: claimantName, role: claimantRole } },
  });

  const adminUrl = `${cfg.baseUrl}/admin`;
  const firmUrl = `${cfg.baseUrl}/professional/${firm.slug}`;
  await Promise.all([
    sendEmail({ to: OWNER_EMAIL, replyTo: email, ...claimOwnerEmail({ firm, claim: saved, adminUrl, firmUrl }) }),
    sendEmail({
      to: email,
      replyTo: OWNER_EMAIL,
      ...claimResultEmail({ firm, status: saved.status, firmUrl, dashboardUrl: `${cfg.baseUrl}/dashboard` }),
    }),
  ]);
  if (saved.status === 'approved') refreshFirmPages(firm);

  return json({ ok: true, status: saved.status, kind: saved.kind });
}
