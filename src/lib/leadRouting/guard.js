// Abuse checks and signed tokens for lead routing. Server only.
import crypto from 'node:crypto';

export const LIMITS = {
  minFillMs: 3000,          // humans take longer than 3 seconds to fill the form
  perIpPerHour: 3,
  perIpPerDay: 8,
  perEmailPerDay: 3,
  duplicateWindowHours: 24, // same email + city again within this window is not re-routed
  maxUrlsInMessage: 2,
  maxField: { name: 120, email: 254, phone: 40, company: 160, city: 80, message: 5000 },
  maxServices: 17,
};

/** Trim and cap a free-text field. */
export function clean(value, max) {
  if (typeof value !== 'string') return '';
  return value.replace(/\u0000/g, '').trim().slice(0, max);
}

/**
 * Silent bot checks. A failure means: answer "ok" and do nothing, so the bot
 * learns nothing.
 */
export function botCheck({ honeypot, elapsedMs }) {
  if (typeof honeypot === 'string' && honeypot.trim() !== '') return 'honeypot filled';
  if (typeof elapsedMs === 'number' && elapsedMs >= 0 && elapsedMs < LIMITS.minFillMs) {
    return 'form filled too fast';
  }
  return null;
}

const URL_RE = /(https?:\/\/|www\.)[^\s]+/gi;

/**
 * Content checks. A hit saves the lead but holds it for a manual look instead
 * of emailing firms or the visitor.
 */
export function holdReason({ name, company, message, elapsedMs }) {
  if (typeof elapsedMs !== 'number') return 'form timing missing (posted without the site form)';
  const urls = (message.match(URL_RE) || []).length;
  if (urls > LIMITS.maxUrlsInMessage) return `message has ${urls} links`;
  const hasUrl = (v) => /(https?:\/\/|www\.)\S+/i.test(v);
  if (hasUrl(name) || hasUrl(company)) return 'link in name or company';
  if (/<\s*a\s|\[url|<\s*script/i.test(message)) return 'HTML or link markup in message';
  return null;
}

/** First address in x-forwarded-for, which Vercel sets. */
export function clientIp(request) {
  const fwd = request.headers.get('x-forwarded-for') || '';
  return fwd.split(',')[0].trim() || request.headers.get('x-real-ip') || '';
}

export function hashIp(ip, secret) {
  if (!ip) return null;
  return crypto.createHmac('sha256', secret || 'ffp-lead-ip').update(ip).digest('hex').slice(0, 32);
}

// ---------------------------------------------------------------------------
// Signed "stop sending me requests" links. The token proves the link came
// from one of our emails for that firm, so nobody can opt a firm out by
// guessing its id.
// ---------------------------------------------------------------------------
export function stopToken(firmId, secret) {
  return crypto.createHmac('sha256', secret).update(`stop-leads:${firmId}`).digest('base64url').slice(0, 32);
}

export function verifyStopToken(firmId, token, secret) {
  if (!firmId || !token || !secret) return false;
  const expected = Buffer.from(stopToken(firmId, secret));
  const given = Buffer.from(String(token));
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}

// Signed link in the owner's email that lets a held request go to firms.
export function releaseToken(leadId, firmSlug, secret) {
  return crypto.createHmac('sha256', secret).update(`release-lead:${leadId}:${firmSlug || ''}`).digest('base64url').slice(0, 32);
}

export function verifyReleaseToken(leadId, firmSlug, token, secret) {
  if (!leadId || !token || !secret) return false;
  const expected = Buffer.from(releaseToken(leadId, firmSlug, secret));
  const given = Buffer.from(String(token));
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}
