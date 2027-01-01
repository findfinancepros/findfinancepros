// Tells a firm promoting itself apart from a client asking for help. Pure
// functions, no database or network (scripts/test-lead-promotion.mjs).
//
// A hit never drops a message. It holds it, and the site owner decides with
// one press (see /leads/release). So when in doubt, hold.

const FINANCE =
  '(?:account(?:ing|ants?|ancy)|book-?keep(?:ing|ers?)|tax(?:es|ation)?|payroll|cpas?|cfos?|audits?|assurance|controllers?|quickbooks|financ(?:e|ial)|advisory|wealth|insolvency)';
const FIRM_WORD = '(?:firm|company|provider|practice|services?|office|agency|group|consultants?|consultancy|specialists?|experts?)';
const SELL_VERB = '(?:provid|offer|speciali[sz]|help|serv|support|assist|deliver|handl|work with|focus)';

const re = (s) => new RegExp(s, 'i');

// What a seller writes. Checked sentence by sentence.
const SELLING = [
  // "We provide bookkeeping", "Our team helps clients with tax"
  re(`\\b(?:we|i|our (?:team|firm|company|experts?|services?|accounting|bookkeeping|tax))\\b.{0,60}\\b${SELL_VERB}\\w*\\b.*\\b${FINANCE}\\b`),
  // "ASN is a professional accounting firm"
  re(`\\b(?:is|are|am|as) (?:a|an|the)\\b.{0,70}\\b${FINANCE}\\b.{0,40}\\b${FIRM_WORD}\\b`),
  // "Numerawise provides professional bookkeeping"
  re(`\\b(?:provides|offers|delivers|specializes|specialises|helps|serves|supports|assists)\\b.*\\b${FINANCE}\\b`),
  // "Licensed CPA firm in Oakville serving the GTA"
  re(`\\b${FINANCE}\\b.{0,80}\\b(?:serving|supporting|for (?:individuals|small|businesses|companies|startups|entrepreneurs))\\b`),
  // "Services include tax preparation", "Services: bookkeeping, payroll"
  re(`^services?\\b(?: also)?(?: include|:).*\\b${FINANCE}\\b`),
];

// Sales talk for any kind of business.
const PITCH = [
  /\b(?:partner|work) with (?:us|\w+) today\b/i,
  /\b(?:call|contact|visit|email)\b.{0,40}\b(?:today|now|us)\b/i,
  /\bbook (?:a|an|your)\b.{0,30}\b(?:call|consultation|appointment|review)\b/i,
  /\bwe (?:offer|provide|deliver|make)\b.{0,120}\byour?\b/i,
  /\bour (?:team|services|experts)\b.{0,120}\byour?\b/i,
  /\bis an? (?:professional|trusted|leading|dedicated|full[- ]service)\b/i,
  /\bhelping (?:you|property owners|businesses|individuals|companies)\b/i,
  /\byour (?:business|finances?|goals|books|needs|financial)\b.*\byour\b/i,
];

// Looking for customers. Holds even when the message also says "looking for".
const SEEKS_CLIENTS = [
  /\bconnect(?:ing)? with (?:businesses|clients|companies|business owners|individuals)\b/i,
  /\b(?:businesses|companies|clients|owners|individuals) (?:that|who) (?:may |might |could |can )?(?:need|benefit|require)\b/i,
  /\b(?:looking for|seeking|want|accepting|taking(?: on)?) (?:new |more )?clients\b/i,
];

// What a client writes, in the first person or as a bare "Need a bookkeeper".
const ASKING = [
  /\b(?:i|we|i'?m|we'?re|i am|we are|i'?ve|we'?ve)\b(?:(?!\b(?:who|that|whose|so)\b).){0,60}\b(?:need|needs|needed|looking (?:for|to)|want|wanted|seeking|searching|require|hoping|would like|'d like|thinking of|trying to|behind|owe|switch(?:ing)?)\b/i,
  /^\W*(?:need|needing|looking for|looking to|seeking|searching for|want|help|require)\b[^?]*$/i,
  /\b(?:help|advise|guide) (?:me|us)\b/i,
  /\bhelp with (?:my|our)\b/i,
  /\b(?:can|could|would) (?:you|someone|anyone|somebody)\b/i,
  /\b(?:how much|what (?:do|would) you charge|do you (?:handle|do|offer|work|take|have)|are you (?:able|taking|available)|is there (?:someone|anyone))\b/i,
  /\b(?:my|our) (?:\w+ )?(?:accountant|bookkeeper|books|taxes|tax return|returns?|cpa)\b.{0,80}\b(?:retir|quit|left|behind|mess|late|overdue|due|moved|passed|ghosted)/i,
];

const COMPACT_FINANCE = /(account(?:ing|ants?)|bookkeep|cpa|cfo|tax(?!i)|payroll|ledger|books)/i;

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');

/** Is the client asking for something, in their own voice? */
export function isAsking(message) {
  return sentences(message).some((s) => ASKING.some((r) => r.test(s)));
}

function sentences(message) {
  return String(message || '')
    .replace(/[\u2018\u2019]/g, "'")
    .match(/[^.!?\n]+[.!?]*/g)?.map((s) => s.trim()).filter(Boolean) || [];
}

/**
 * Why this looks like a firm promoting itself, or null.
 * An empty message is not a reason: many real clients only tick services.
 */
export function promotionReason({ name = '', company = '', message = '' }) {
  const parts = sentences(message);
  if (parts.some((s) => SEEKS_CLIENTS.some((r) => r.test(s)))) return 'the message is looking for clients';
  if (isAsking(message)) return null;
  if (parts.some((s) => SELLING.some((r) => r.test(s)))) return 'the message offers finance services';
  if (parts.filter((s) => PITCH.some((r) => r.test(s))).length) return 'the message reads like an advert';
  if (COMPACT_FINANCE.test(norm(company)) || (!company && COMPACT_FINANCE.test(name))) {
    return 'the company name is an accounting or finance firm';
  }
  return null;
}

const FREE_MAIL = new Set([
  'gmail.com', 'googlemail.com', 'outlook.com', 'hotmail.com', 'hotmail.ca', 'live.com', 'live.ca', 'msn.com',
  'yahoo.com', 'yahoo.ca', 'ymail.com', 'icloud.com', 'me.com', 'mac.com', 'aol.com', 'proton.me', 'protonmail.com',
  'gmx.com', 'mail.com', 'zoho.com', 'rogers.com', 'bell.net', 'sympatico.ca', 'shaw.ca', 'telus.net', 'comcast.net',
  'att.net', 'verizon.net', 'sbcglobal.net', 'cox.net', 'charter.net', 'videotron.ca',
]);

/** The sender's own domain, or null for a shared mailbox provider. */
export function businessDomain(email) {
  const domain = String(email || '').toLowerCase().split('@')[1] || '';
  // Plain letters only, so it can't act as a wildcard in a database filter.
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain) || FREE_MAIL.has(domain)) return null;
  return domain;
}

/**
 * Same request sent again under another email: same phone in the same city,
 * or the same text anywhere. `recent` is the last 24 hours of leads.
 */
export function repeatReason(lead, recent) {
  const digits = (v) => String(v || '').replace(/\D/g, '').slice(-10);
  const phone = digits(lead.phone);
  const text = norm(lead.message);
  for (const r of recent) {
    if (phone.length === 10 && digits(r.phone) === phone && (r.city || '') === (lead.city || '')) {
      return 'Same phone number and city as a request in the last 24 hours';
    }
    if (text.length >= 40 && norm(r.message) === text) return 'Same message as a request in the last 24 hours';
  }
  return null;
}
