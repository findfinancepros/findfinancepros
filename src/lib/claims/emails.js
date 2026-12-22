// Email copy for firm claims. Each builder returns { subject, html, text }.
// House rules: no em dashes, and never call a firm a CPA firm.
import {
  OWNER_EMAIL,
  SENDER_IDENTITY,
  escapeHtml,
  shell,
  header,
  p,
  detailRows,
  textRows,
} from '../leadRouting/emails.js';

export const FROM = 'FindFinancePros <noreply@findfinancepros.com>';

const footer = (why) => `${escapeHtml(why)}<br /><br />${escapeHtml(SENDER_IDENTITY)}`;

export function codeEmail({ code }) {
  const subject = `${code} is your FindFinancePros sign-in code`;
  const why =
    'You are receiving this because someone entered this email address to sign in to FindFinancePros. If it was not you, ignore this email and nothing will happen.';
  const html = shell(
    `${header('Your sign-in code')}
      <div style="padding:20px 24px 8px">
        ${p('Enter this code on FindFinancePros to sign in:')}
        <p style="margin:0 0 18px;font-size:30px;letter-spacing:6px;font-weight:700;color:#0e221c">${escapeHtml(code)}</p>
        ${p('The code works once and expires within an hour. Never share it with anyone.')}
      </div>`,
    footer(why)
  );
  const text = [
    'Your FindFinancePros sign-in code:',
    '',
    code,
    '',
    'The code works once and expires within an hour. Never share it with anyone.',
    '',
    '---',
    why,
    SENDER_IDENTITY,
  ].join('\n');
  return { subject, html, text };
}

/** To the site owner when a claim is made. */
export function claimOwnerEmail({ firm, claim, adminUrl, firmUrl }) {
  const needsReview = claim.status === 'pending';
  const subject = needsReview
    ? `${claim.kind === 'dispute' ? 'Disputed claim' : 'Claim to review'}: ${firm.name}`
    : `Listing claimed: ${firm.name} (approved automatically)`;
  const rows = [
    ['Firm', `${firm.name} (${firm.city_label || firm.city}, ${firm.province || ''})`],
    ['Listing', firmUrl],
    ['Claimant', claim.claimant_name],
    ['Role', claim.claimant_role],
    ['Sign-in email', claim.email],
    ['Firm website', claim.website_domain],
    ['How it was checked', claim.method === 'domain_match' ? 'Email domain matches the website' : 'Needs your review'],
    ['Why', claim.reason],
    ['Matches listed email', claim.matches_listed_email ? 'Yes' : 'No'],
    ['Message', claim.message],
  ];
  const lead = needsReview
    ? 'A firm claim is waiting for your review. Approve or reject it on the admin page.'
    : 'A firm claimed its listing with an email on its own website domain, so it was approved automatically. You can remove the owner on the admin page if something looks wrong.';
  const html = shell(
    `${header(needsReview ? 'Claim to review' : 'Listing claimed', firm.name)}
      <div style="padding:20px 24px 8px">${p(escapeHtml(lead))}</div>
      ${detailRows(rows)}
      <div style="padding:20px 24px 4px">${p(`<a href="${escapeHtml(adminUrl)}">Open the admin page</a>`)}</div>`,
    footer('Sent to the FindFinancePros site owner.')
  );
  const text = [lead, '', textRows(rows), '', `Admin page: ${adminUrl}`].join('\n');
  return { subject, html, text };
}

/** To the claimant with the result. */
export function claimResultEmail({ firm, status, note, dashboardUrl }) {
  const name = firm.name;
  let subject;
  let lines;
  if (status === 'approved') {
    subject = `You now manage ${name} on FindFinancePros`;
    lines = [
      `Your claim for ${name} is approved. You can now update your listing and see the client requests sent to you.`,
      `Sign in with this email address at ${dashboardUrl}.`,
    ];
  } else if (status === 'pending') {
    subject = `We received your claim for ${name}`;
    lines = [
      `Thanks. We received your claim for ${name}. Your email address is not on the firm's website domain, so we check these claims by hand.`,
      'We will email you when it is approved, usually within a few business days. If we need proof of your role, we will ask.',
    ];
  } else {
    subject = `Your claim for ${name} was not approved`;
    lines = [
      `We could not approve your claim for ${name}.`,
      note ? `Note from our team: ${note}` : '',
      `If you think this is a mistake, reply to this email or write to ${OWNER_EMAIL}.`,
    ].filter(Boolean);
  }
  const why = `You are receiving this because you asked to claim ${name} on FindFinancePros.`;
  const html = shell(
    `${header(subject)}
      <div style="padding:20px 24px 8px">${lines.map((l) => p(escapeHtml(l))).join('')}</div>`,
    footer(why)
  );
  const text = [...lines, '', '---', why, SENDER_IDENTITY].join('\n');
  return { subject, html, text };
}

/** To a previous owner whose access was removed or transferred. */
export function accessRemovedEmail({ firm }) {
  const subject = `Your access to ${firm.name} on FindFinancePros has changed`;
  const lines = [
    `You no longer manage the ${firm.name} listing on FindFinancePros.`,
    `If you think this is a mistake, reply to this email or write to ${OWNER_EMAIL}.`,
  ];
  const html = shell(
    `${header(subject)}<div style="padding:20px 24px 8px">${lines.map((l) => p(escapeHtml(l))).join('')}</div>`,
    footer(`You are receiving this because you managed ${firm.name} on FindFinancePros.`)
  );
  return { subject, html, text: [...lines, '', SENDER_IDENTITY].join('\n') };
}

/** To the site owner when a firm asks to change its name or city. */
export function changeRequestOwnerEmail({ firm, requests, adminUrl, actorEmail }) {
  const subject = `Listing change to review: ${firm.name}`;
  const rows = requests.map((r) => [r.field === 'name' ? 'Name' : 'City', `${r.old_value || 'Not set'} to ${r.new_label || r.new_value}`]);
  rows.push(['Requested by', actorEmail]);
  const lead = `${firm.name} asked to change its listing. Name and city changes wait for your review.`;
  const html = shell(
    `${header('Listing change to review', firm.name)}
      <div style="padding:20px 24px 8px">${p(escapeHtml(lead))}</div>
      ${detailRows(rows)}
      <div style="padding:20px 24px 4px">${p(`<a href="${escapeHtml(adminUrl)}">Open the admin page</a>`)}</div>`,
    footer('Sent to the FindFinancePros site owner.')
  );
  return { subject, html, text: [lead, '', textRows(rows), '', `Admin page: ${adminUrl}`].join('\n') };
}

/** To the firm owner when a name or city change is decided. */
export function changeResultEmail({ firm, request, approved, note, dashboardUrl }) {
  const field = request.field === 'name' ? 'name' : 'city';
  const subject = approved ? `Your ${field} change for ${firm.name} is live` : `Your ${field} change for ${firm.name} was not approved`;
  const lines = approved
    ? [`We approved your change to the listing ${field}. It now shows on your listing.`]
    : [`We could not approve your change to the listing ${field}.`, note ? `Note from our team: ${note}` : ''].filter(Boolean);
  lines.push(`Manage your listing at ${dashboardUrl}.`);
  const html = shell(
    `${header(subject)}<div style="padding:20px 24px 8px">${lines.map((l) => p(escapeHtml(l))).join('')}</div>`,
    footer(`You are receiving this because you manage ${firm.name} on FindFinancePros.`)
  );
  return { subject, html, text: [...lines, '', SENDER_IDENTITY].join('\n') };
}
