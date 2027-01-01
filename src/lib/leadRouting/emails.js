// Email copy for lead routing. Each builder returns { subject, html, text }.
// House rules for this copy: no em dashes, and never call a firm a CPA firm.

export const SITE_URL = 'https://www.findfinancepros.com';
export const OWNER_EMAIL = 'fahad@findfinancepros.com';
export const SENDER_IDENTITY =
  'FindFinancePros is operated by FPnA People Inc., Suite 1400, 18 King St E, Toronto, ON M5C 1C4, Canada.';

export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Turn slugs into readable labels using the services table when we have it. */
export function serviceLabels(slugs, labelBySlug = {}) {
  return (slugs || []).map(
    (s) => labelBySlug[s] || s.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

function joinList(items) {
  if (items.length <= 1) return items.join('');
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

function place(lead) {
  return [lead.cityLabel, lead.provinceLabel].filter(Boolean).join(', ');
}

export function shell(inner, footer) {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f6f7f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111">
    <div style="max-width:620px;margin:0 auto;background:#fff;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden">
      ${inner}
      <div style="padding:16px 24px;border-top:1px solid #e5e7eb;font-size:12px;line-height:1.6;color:#64748b">${footer}</div>
    </div>
  </body>
</html>`;
}

export function header(title, sub) {
  return `<div style="padding:20px 24px;background:#0e221c;color:#fff">
        <h1 style="margin:0;font-size:18px">${escapeHtml(title)}</h1>
        ${sub ? `<p style="margin:6px 0 0;font-size:13px;color:#d4a853">${escapeHtml(sub)}</p>` : ''}
      </div>`;
}

export function p(text) {
  return `<p style="margin:0 0 14px;line-height:1.6;font-size:15px">${text}</p>`;
}

export function detailRows(rows) {
  return `<table style="width:100%;border-collapse:collapse;font-size:14px">${rows
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #eee;font-weight:600;color:#334;vertical-align:top;width:150px">${escapeHtml(label)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #eee;color:#111;white-space:pre-wrap">${
            value && String(value).trim() ? escapeHtml(value) : '<span style="color:#999">Not given</span>'
          }</td>
        </tr>`
    )
    .join('')}</table>`;
}

export function textRows(rows) {
  return rows.map(([label, value]) => `${label}: ${value && String(value).trim() ? value : 'Not given'}`).join('\n');
}

function leadRows(lead, labels, { locked = false } = {}) {
  const rows = [];
  if (!locked) {
    rows.push(['Name', lead.name], ['Email', lead.email], ['Phone', lead.phone]);
  }
  rows.push(
    ['Company', locked ? '' : lead.company],
    ['Location', place(lead)],
    ['Services', labels.join(', ')],
    ['Message', lead.message]
  );
  return rows;
}

// ---------------------------------------------------------------------------
// 1. To each matched firm
// ---------------------------------------------------------------------------
/**
 * @param {object} opts
 * @param {'full'|'preview'} opts.visibility  'preview' hides the visitor's
 *   contact details. Not used yet; it is here for the later locked-lead step.
 */
export function firmEmail({ lead, firm, labels, scope, stopUrl, claimUrl = null, dashboardUrl = null, visibility = 'full' }) {
  const locked = visibility === 'preview';
  const where = place(lead) || 'your area';
  const what = labels.length ? joinList(labels) : 'finance and accounting help';
  const subject = `New client request in ${lead.cityLabel || where}: ${labels[0] || 'finance help'}${
    labels.length > 1 ? ` and ${labels.length - 1} more` : ''
  }`;
  const firstName = (lead.name || '').split(/\s+/)[0] || 'the client';

  const intro =
    scope === 'province'
      ? `A business in ${where} is looking for ${what} and sent a request through FindFinancePros. No listed firm in ${lead.cityLabel || 'their city'} offers this, so we sent it to a few firms elsewhere in ${lead.provinceLabel || 'the area'}, including yours.`
      : scope === 'referring_firm'
        ? `A business in ${where} viewed your FindFinancePros listing and then sent a request for ${what}.`
        : `A business in ${where} is looking for ${what} and sent a request through FindFinancePros. Your listing matches it, so we sent it to you and up to two other firms.`;

  const replyLine = locked
    ? 'The client\u2019s contact details are hidden in this preview.'
    : `Reply to this email to answer ${firstName} directly.`;
  let claimLine;
  let claimHtml;
  if (dashboardUrl) {
    claimLine = `You can see this request and update your listing in your FindFinancePros dashboard: ${dashboardUrl}`;
    claimHtml = `You can see this request and update your listing in your <a href="${escapeHtml(dashboardUrl)}" style="color:#0e221c">FindFinancePros dashboard</a>.`;
  } else if (claimUrl) {
    claimLine = `Claim your free listing to update your profile and see every request sent to you: ${claimUrl}`;
    claimHtml = `<a href="${escapeHtml(claimUrl)}" style="color:#0e221c">Claim your free listing</a> to update your profile and see every request sent to you.`;
  } else {
    claimLine =
      'Free listing claims are coming soon. Once they open, you can update your profile and see every request sent to you.';
    claimHtml = escapeHtml(claimLine);
  }
  const whyLine = `You are receiving this because ${firm.name} is listed on FindFinancePros with this email address, and this request matches the location and services on your listing. FindFinancePros does not charge for this introduction.`;
  const stopLine = `To stop receiving client requests, use this link: ${stopUrl}. You can also email ${OWNER_EMAIL}.`;

  const rows = leadRows(lead, labels, { locked });

  const html = shell(
    `${header('New client request', `For ${firm.name}`)}
      <div style="padding:20px 24px 8px">
        ${p(`Hello ${escapeHtml(firm.name)},`)}
        ${p(escapeHtml(intro))}
      </div>
      ${detailRows(rows)}
      <div style="padding:20px 24px 4px">
        ${p(escapeHtml(replyLine))}
        ${p(`<span style="color:#475569">${claimHtml}</span>`)}
      </div>`,
    `${escapeHtml(whyLine)}<br /><br />
     To stop receiving client requests, <a href="${escapeHtml(stopUrl)}" style="color:#475569">click here</a>, or email
     <a href="mailto:${OWNER_EMAIL}" style="color:#475569">${OWNER_EMAIL}</a>.<br /><br />
     ${escapeHtml(SENDER_IDENTITY)}`
  );

  const text = [
    `Hello ${firm.name},`,
    '',
    intro,
    '',
    textRows(rows),
    '',
    replyLine,
    '',
    claimLine,
    '',
    '---',
    whyLine,
    stopLine,
    SENDER_IDENTITY,
  ].join('\n');

  return { subject, html, text };
}

// ---------------------------------------------------------------------------
// 2. To the visitor
// ---------------------------------------------------------------------------
export function visitorEmail({ lead, labels, picks, scope }) {
  const name = (lead.name || '').split(/\s+/)[0] || 'there';
  const what = labels.length ? joinList(labels) : 'your request';
  const footer = `${SENDER_IDENTITY} Read our <a href="${SITE_URL}/privacy" style="color:#475569">privacy policy</a>.`;
  const footerText = `${SENDER_IDENTITY} Privacy policy: ${SITE_URL}/privacy`;

  if (!picks.length) {
    const subject = 'We received your request';
    const body = [
      `Thanks for using FindFinancePros. We received your request for ${what}${lead.cityLabel ? ` in ${place(lead)}` : ''}.`,
      'We could not find a listed firm that matches it yet, so we will look at it ourselves and get back to you within one business day.',
    ];
    return {
      subject,
      html: shell(
        `${header('We received your request')}
         <div style="padding:20px 24px 8px">${p(`Hi ${escapeHtml(name)},`)}${body.map((b) => p(escapeHtml(b))).join('')}${p('The FindFinancePros team')}</div>`,
        footer
      ),
      text: [`Hi ${name},`, '', ...body, '', 'The FindFinancePros team', '', '---', footerText].join('\n'),
    };
  }

  const n = picks.length;
  const subject = n === 1 ? 'Your request went to 1 firm' : `Your request went to ${n} firms`;
  const lead1 =
    scope === 'province'
      ? `No listed firm in ${lead.cityLabel} offers ${what} yet, so we sent your request to ${n === 1 ? 'this firm' : `these ${n} firms`} elsewhere in ${lead.provinceLabel}:`
      : `We sent your request for ${what}${lead.cityLabel ? ` in ${place(lead)}` : ''} to ${n === 1 ? 'this firm' : `these ${n} firms`}:`;
  const after = [
    'They have your name, contact details and message, and may contact you directly. If you have not heard from anyone in a few business days, reply to this email and we will help.',
    'Each firm is independent. FindFinancePros does not check their credentials or guarantee their work, so please make your own checks before you hire one.',
  ];

  const listHtml = picks
    .map(({ firm }) => {
      const loc = [firm.city_label, firm.province].filter(Boolean).join(', ');
      return `<li style="margin:0 0 8px"><a href="${SITE_URL}/professional/${encodeURIComponent(firm.slug)}" style="color:#0e221c;font-weight:600">${escapeHtml(firm.name)}</a>${loc ? ` <span style="color:#64748b">(${escapeHtml(loc)})</span>` : ''}</li>`;
    })
    .join('');
  const listText = picks
    .map(({ firm }) => {
      const loc = [firm.city_label, firm.province].filter(Boolean).join(', ');
      return `- ${firm.name}${loc ? ` (${loc})` : ''}: ${SITE_URL}/professional/${firm.slug}`;
    })
    .join('\n');

  return {
    subject,
    html: shell(
      `${header('Your request is on its way')}
       <div style="padding:20px 24px 8px">
         ${p(`Hi ${escapeHtml(name)},`)}
         ${p(escapeHtml(lead1))}
         <ul style="margin:0 0 16px;padding-left:20px;font-size:15px;line-height:1.5">${listHtml}</ul>
         ${after.map((b) => p(escapeHtml(b))).join('')}
         ${p('The FindFinancePros team')}
       </div>`,
      footer
    ),
    text: [`Hi ${name},`, '', lead1, listText, '', ...after, '', 'The FindFinancePros team', '', '---', footerText].join('\n'),
  };
}

// ---------------------------------------------------------------------------
// 3. To the site owner
// ---------------------------------------------------------------------------
export function ownerEmail({ lead, labels, outcome, note, deliveries = [], testTo = null, releaseUrl = null }) {
  const tag = testTo ? '[TEST] ' : '';
  const where = lead.cityLabel || 'no city';
  const subjects = {
    routed: `${tag}New lead sent to ${deliveries.length} firm${deliveries.length === 1 ? '' : 's'} (${where})`,
    no_match: `${tag}New lead, no firm matched (${where}): please route it by hand`,
    held: `${tag}New lead held for review (${where})`,
    duplicate: `${tag}Repeat request, not sent again (${where})`,
    disabled: `${tag}New lead (${where}), routing is switched off`,
  };
  const subject = subjects[outcome] || `${tag}New lead from FindFinancePros`;

  const explain = {
    routed: 'Sent to the firms below. The visitor got a confirmation naming them.',
    no_match: 'No firm matched, so nothing went to firms. The visitor was told you will follow up within one business day.',
    held: 'Nothing has gone to firms or the visitor. If this is a real client, press the button below to send it on. If not, you can ignore this email.',
    duplicate: 'This repeats a request from the last 24 hours, so it was not sent to firms again.',
    disabled: 'Lead routing is off (LEAD_ROUTING_ENABLED is not "true"), so only you got this. The visitor got the standard confirmation.',
  }[outcome];

  const rows = leadRows(lead, labels);
  const deliveryTable = deliveries.length
    ? `<table style="width:100%;border-collapse:collapse;font-size:13px">
         <tr style="background:#f1f5f9"><th align="left" style="padding:6px 12px">Firm</th><th align="left" style="padding:6px 12px">Sent to</th><th align="left" style="padding:6px 12px">Why</th><th align="left" style="padding:6px 12px">Result</th></tr>
         ${deliveries
           .map(
             (d) => `<tr>
               <td style="padding:6px 12px;border-bottom:1px solid #eee"><a href="${SITE_URL}/professional/${encodeURIComponent(d.slug)}">${escapeHtml(d.name)}</a>${d.priority ? ' (featured)' : ''}</td>
               <td style="padding:6px 12px;border-bottom:1px solid #eee">${escapeHtml(d.email)}${testTo ? `<br /><span style="color:#b45309">test: went to ${escapeHtml(testTo)}</span>` : ''}</td>
               <td style="padding:6px 12px;border-bottom:1px solid #eee">${escapeHtml(d.scope)}</td>
               <td style="padding:6px 12px;border-bottom:1px solid #eee">${escapeHtml(d.status)}${d.error ? `: ${escapeHtml(d.error)}` : ''}</td>
             </tr>`
           )
           .join('')}
       </table>`
    : '';

  const html = shell(
    `${header(subject.replace(tag, ''), testTo ? `Test mode: every email went to ${testTo}` : '')}
     <div style="padding:16px 24px 4px">${p(escapeHtml(explain))}${note ? p(`<span style="color:#475569">${escapeHtml(note)}</span>`) : ''}</div>
     ${deliveryTable}
     ${releaseUrl ? `<div style="padding:4px 24px 12px"><a href="${escapeHtml(releaseUrl)}" style="display:inline-block;background:#0e221c;color:#fff;text-decoration:none;font-size:15px;font-weight:600;padding:12px 20px;border-radius:8px">Review and send to firms</a></div>` : ''}
     <div style="padding:16px 24px 0"><strong style="font-size:14px">Request</strong></div>
     ${detailRows(rows)}`,
    'Sent automatically by FindFinancePros lead routing.'
  );

  const text = [
    explain,
    note || '',
    releaseUrl ? `Review and send to firms: ${releaseUrl}` : '',
    '',
    ...deliveries.map(
      (d) => `- ${d.name} <${d.email}> (${d.scope}${d.priority ? ', featured' : ''}): ${d.status}${d.error ? `: ${d.error}` : ''}`
    ),
    '',
    textRows(rows),
  ].join('\n');

  return { subject, html, text };
}
