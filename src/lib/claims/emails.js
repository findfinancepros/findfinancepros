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
import { listingChecklist } from './checklist.js';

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

/**
 * To a firm when its claim is approved: where its page is, how to sign in, up
 * to three things its own listing still lacks, and when we will write again.
 * Only about the firm's account. Keep offers and promotion out of it.
 */
function claimApprovedEmail({ firm, firmUrl, dashboardUrl }) {
  const name = firm.name;
  const subject = `You now manage ${name} on FindFinancePros`;
  const todo = listingChecklist(firm).filter((i) => !i.done).slice(0, 3);
  const requestsTo = String(firm.email || '').trim();
  const opening = `Your claim for ${name} is approved.`;
  const signIn = 'Sign in with this email address. We send you a code each time, so there is no password to remember.';
  const todoIntro = todo.length === 1 ? 'One thing is worth doing first:' : `${todo.length === 2 ? 'Two' : 'Three'} things are worth doing first:`;
  const requests = requestsTo
    ? `When a client request matches your city and services, we email it to ${requestsTo}. We write only when there is one.`
    : 'When a client request matches your city and services, we email it to the address on your listing.';
  const help = 'If something on your page is wrong and you cannot change it, reply to this email and we will fix it.';
  const why = `You are receiving this because you claimed ${name} on FindFinancePros.`;

  const link = (href, label) => `<a href="${escapeHtml(href)}" style="color:#0e221c;font-weight:600">${escapeHtml(label)}</a>`;
  const html = shell(
    `${header('You now manage your listing', name)}
      <div style="padding:20px 24px 8px">
        ${p(escapeHtml(opening))}
        ${p(`${link(firmUrl, 'See your page')} &nbsp;&middot;&nbsp; ${link(dashboardUrl, 'Open your dashboard')}`)}
        ${p(escapeHtml(signIn))}
        ${
          todo.length
            ? `${p(escapeHtml(todoIntro))}<ul style="margin:0 0 16px;padding-left:20px;font-size:15px;line-height:1.6">${todo
                .map((i) => `<li style="margin:0 0 8px"><strong>${escapeHtml(i.title)}.</strong> ${escapeHtml(i.why)}</li>`)
                .join('')}</ul>`
            : ''
        }
        ${p(escapeHtml(requests))}
        ${p(escapeHtml(help))}
      </div>`,
    footer(why)
  );
  const text = [
    opening,
    '',
    `Your page: ${firmUrl}`,
    `Your dashboard: ${dashboardUrl}`,
    '',
    signIn,
    '',
    ...(todo.length ? [todoIntro, ...todo.map((i) => `- ${i.title}. ${i.why}`), ''] : []),
    requests,
    '',
    help,
    '',
    '---',
    why,
    SENDER_IDENTITY,
  ].join('\n');
  return { subject, html, text };
}

/** To the claimant with the result. */
export function claimResultEmail({ firm, status, note, firmUrl, dashboardUrl }) {
  if (status === 'approved') return claimApprovedEmail({ firm, firmUrl, dashboardUrl });
  const name = firm.name;
  let subject;
  let lines;
  if (status === 'pending') {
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
