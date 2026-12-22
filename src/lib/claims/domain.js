// Decide whether a claimant's email proves they work at the firm: the email's
// domain has to match the domain of the firm's own website.

// Free and consumer mail services. An address here never proves who runs a firm.
export const FREE_EMAIL_DOMAINS = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.ca', 'ymail.com', 'rocketmail.com',
  'hotmail.com', 'hotmail.ca', 'outlook.com', 'live.com', 'live.ca', 'msn.com', 'passport.com',
  'aol.com', 'icloud.com', 'me.com', 'mac.com', 'proton.me', 'protonmail.com', 'pm.me',
  'gmx.com', 'gmx.net', 'mail.com', 'zoho.com', 'zohomail.com', 'yandex.com', 'yandex.ru',
  'fastmail.com', 'hey.com', 'tutanota.com', 'tuta.io', 'inbox.com', 'mail.ru', 'qq.com',
  '163.com', '126.com', 'rediffmail.com', 'comcast.net', 'verizon.net', 'att.net', 'sbcglobal.net',
  'bellsouth.net', 'cox.net', 'charter.net', 'earthlink.net', 'shaw.ca', 'rogers.com',
  'sympatico.ca', 'bell.net', 'telus.net', 'videotron.ca', 'cogeco.ca', 'eastlink.ca',
  'sasktel.net', 'mts.net',
]);

// Website hosts that many unrelated firms share. A site on one of these can't
// be matched to an email domain, so the claim goes to review.
export const SHARED_SITE_DOMAINS = [
  'google.com', 'sites.google.com', 'business.site', 'wixsite.com', 'wix.com', 'editorx.io',
  'squarespace.com', 'wordpress.com', 'weebly.com', 'godaddysites.com', 'webflow.io', 'carrd.co',
  'square.site', 'mystrikingly.com', 'strikingly.com', 'jimdosite.com', 'jimdo.com', 'yolasite.com',
  'site123.me', 'webnode.com', 'github.io', 'netlify.app', 'vercel.app', 'pages.dev', 'herokuapp.com',
  'linktr.ee', 'facebook.com', 'linkedin.com', 'instagram.com', 'twitter.com', 'x.com', 'yelp.com',
  'yelp.ca', 'yellowpages.ca', 'yellowpages.com', 'cpacanada.ca', 'cpaontario.ca', 'blogspot.com',
  'medium.com', 'substack.com', 'calendly.com', 'bit.ly', 'example.com',
];

function endsWithDomain(host, domain) {
  return host === domain || host.endsWith(`.${domain}`);
}

export function emailDomain(email) {
  const at = String(email || '').trim().toLowerCase().lastIndexOf('@');
  if (at < 1) return '';
  return String(email).trim().toLowerCase().slice(at + 1).replace(/\.$/, '');
}

/** Hostname of a website without "www.", or '' if it can't be read. */
export function websiteDomain(website) {
  let raw = String(website || '').trim();
  if (!raw) return '';
  if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`;
  try {
    const host = new URL(raw).hostname.toLowerCase().replace(/\.$/, '');
    return host.replace(/^www\d?\./, '');
  } catch {
    return '';
  }
}

/**
 * @returns {{ match: boolean, emailDomain: string, websiteDomain: string, reason: string }}
 */
export function checkDomainMatch(email, website) {
  const e = emailDomain(email);
  const w = websiteDomain(website);
  const out = (match, reason) => ({ match, emailDomain: e, websiteDomain: w, reason });
  if (!e || !e.includes('.')) return out(false, 'The email address is not valid.');
  if (FREE_EMAIL_DOMAINS.has(e)) return out(false, `${e} is a free email service, so it does not show who runs the firm.`);
  if (!w || !w.includes('.')) return out(false, 'The listing has no website to compare the email with.');
  if (SHARED_SITE_DOMAINS.some((d) => endsWithDomain(w, d)))
    return out(false, `The firm's website is on ${w}, a shared host, so its domain can't be matched.`);
  if (FREE_EMAIL_DOMAINS.has(w)) return out(false, 'The listing website is a mail service.');
  // Exact match, or one is a subdomain of the other (mail.abc.com and abc.com).
  if (endsWithDomain(e, w) || endsWithDomain(w, e)) return out(true, '');
  return out(false, `The email domain ${e} does not match the firm's website ${w}.`);
}
