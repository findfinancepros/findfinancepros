// Switches for firm claims (Vercel environment variables):
//   CLAIMS_ENABLED          "true" turns claims and firm sign-in on. Anything
//                           else: the firm page says claims are coming soon,
//                           and the claim and sign-in APIs refuse.
//   CLAIMS_TEST_ALLOWLIST   comma-separated emails. Outside production, sign-in
//                           codes are sent only to these addresses (default:
//                           the admin emails), so a preview never emails a
//                           real firm. Ignored in production.
//   ADMIN_EMAILS            comma-separated emails that can open /admin.
//                           Default: fahad@findfinancepros.com.
//   LEAD_ROUTING_SECRET     reused to salt IP hashes for rate limits.
import { OWNER_EMAIL, SITE_URL } from '../leadRouting/emails.js';

function list(value) {
  return String(value || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export const CODE_LIMITS = {
  perEmailPerHour: 5,
  perIpPerHour: 15,
};

export function claimsConfig(env = process.env) {
  const enabled = env.CLAIMS_ENABLED === 'true';
  const isProd = env.VERCEL_ENV === 'production';
  const adminEmails = list(env.ADMIN_EMAILS);
  if (!adminEmails.length) adminEmails.push(OWNER_EMAIL);
  const allowlist = list(env.CLAIMS_TEST_ALLOWLIST);
  const testAllowlist = isProd ? null : allowlist.length ? allowlist : adminEmails;
  const baseUrl = (
    env.CLAIMS_BASE_URL ||
    (isProd ? SITE_URL : env.VERCEL_URL ? `https://${env.VERCEL_URL}` : SITE_URL)
  ).replace(/\/$/, '');
  return { enabled, isProd, adminEmails, testAllowlist, baseUrl, secret: env.LEAD_ROUTING_SECRET || 'ffp-claims' };
}

export function isAdminEmail(email, cfg) {
  return Boolean(email) && cfg.adminEmails.includes(String(email).toLowerCase());
}

/** Outside production, only test addresses may receive a code. */
export function mayReceiveCode(email, cfg) {
  if (!cfg.testAllowlist) return true;
  return cfg.testAllowlist.includes(String(email).toLowerCase());
}

/** Public flag, safe to read in server components. */
export function claimsEnabled() {
  return process.env.CLAIMS_ENABLED === 'true';
}
