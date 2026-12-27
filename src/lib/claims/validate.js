// Check a firm owner's edits. Pure, so it can be tested without a database.
import { isValidEmail } from '../leadRouting/match.js';

export const EDIT_LIMITS = {
  summary: 500,
  about: 3000,
  phone: 40,
  website: 300,
  name: 160,
  maxServices: 12,
  contact: 120,
  title: 120,
  tagline: 160,
  pricing: 200,
  serviceArea: 250,
  listItem: 60,
  maxListItems: 15,
  maxTeam: 40,
};

/**
 * Columns the page shows that an owner may change, but that the database does
 * not let an owner's own sign-in write. The server saves these after checking
 * ownership, and keeps the old values in firm_edit_log.
 */
export const SERVER_SAVED = [
  'long_description',
  'contact',
  'title',
  'tagline',
  'min_engagement',
  'service_area',
  'linkedin',
  'team_size',
  'year_founded',
  'free_consultation',
  'languages',
  'certifications',
  'industries',
  'team',
];

function text(v) {
  return typeof v === 'string' ? v.replace(/\u0000/g, '').trim() : '';
}

/** One line of text: line breaks and repeated spaces become one space. */
function line(v) {
  return text(v).replace(/\s+/g, ' ');
}

/** "English, French" or ['English', 'French'] to a clean list without repeats. */
export function listFrom(v) {
  const raw = Array.isArray(v) ? v : typeof v === 'string' ? v.split(/[,;\n]/) : [];
  const out = new Map();
  for (const item of raw.map(line).filter(Boolean)) if (!out.has(item.toLowerCase())) out.set(item.toLowerCase(), item);
  return [...out.values()];
}

/** Team rows as stored: a name, and a title and credentials when given. */
export function teamFrom(v) {
  return (Array.isArray(v) ? v : [])
    .map((m) => ({ name: line(m?.name), title: line(m?.title) || null, credentials: line(m?.credentials) || null }))
    .filter((m) => m.name || m.title || m.credentials);
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Text from a multi-line box. Browsers send \r\n, the database holds \n. */
function lines(v) {
  return text(v).replace(/\r\n?/g, '\n');
}

export function normalizeWebsite(v) {
  let raw = text(v);
  if (!raw) return '';
  if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`;
  try {
    const u = new URL(raw);
    if (!['http:', 'https:'].includes(u.protocol) || !u.hostname.includes('.')) return null;
    return u.toString().replace(/\/$/, '');
  } catch {
    return null;
  }
}

/**
 * `description` is the short summary shown in lists. `about` is the main text
 * on the firm's page (the long_description column). A page with no main text
 * shows the summary instead.
 *
 * @param {object} input   fields the owner sent (only those present are changed)
 * @param {object} current the firm row
 * @param {{ serviceSlugs:string[], citySlugs:string[], industrySlugs?:string[] }} ref
 * @returns {{ live:object, pending:Array<{field:string, old_value:string, new_value:string}>, errors:string[] }}
 */
export function checkEdits(input, current, { serviceSlugs, citySlugs, industrySlugs = [] }) {
  const live = {};
  const pending = [];
  const errors = [];
  const has = (k) => Object.prototype.hasOwnProperty.call(input || {}, k);

  if (has('description')) {
    const v = lines(input.description);
    if (v !== lines(current.description)) {
      if (!v) errors.push('Please write a short summary.');
      else if (v.length > EDIT_LIMITS.summary) errors.push(`Keep the short summary under ${EDIT_LIMITS.summary} characters.`);
      else live.description = v;
    }
  }
  if (has('about')) {
    const v = lines(input.about);
    if (v !== lines(current.long_description)) {
      if (v.length > EDIT_LIMITS.about) errors.push(`Keep the text about your firm under ${EDIT_LIMITS.about} characters.`);
      else live.long_description = v || null;
    }
  }
  if (has('services')) {
    const list = Array.isArray(input.services) ? [...new Set(input.services.map(text).filter(Boolean))] : null;
    if (!list) errors.push('Services must be a list.');
    else if (!list.length) errors.push('Choose at least one service.');
    else if (list.length > EDIT_LIMITS.maxServices) errors.push(`Choose up to ${EDIT_LIMITS.maxServices} services.`);
    else if (list.some((s) => !serviceSlugs.includes(s))) errors.push('One of the services is not recognized.');
    else if (JSON.stringify([...list].sort()) !== JSON.stringify([...(current.services || [])].sort())) live.services = list;
  }
  if (has('phone')) {
    const v = text(input.phone);
    if (v.length > EDIT_LIMITS.phone || (v && !/^[+()\d\s.\-x]{7,}$/i.test(v))) errors.push('Please enter a valid phone number.');
    else if (v !== (current.phone || '')) live.phone = v || null;
  }
  if (has('email')) {
    const v = text(input.email).toLowerCase();
    if (v && !isValidEmail(v)) errors.push('Please enter a valid email address.');
    else if (v !== (current.email || '').toLowerCase()) live.email = v || null;
  }
  if (has('website')) {
    const v = normalizeWebsite(input.website);
    if (v === null || (v && v.length > EDIT_LIMITS.website)) errors.push('Please enter a valid website address.');
    else if (v !== (current.website || '').replace(/\/$/, '')) live.website = v || null;
  }
  if (has('leadsPaused')) {
    const paused = input.leadsPaused === true;
    if (paused !== Boolean(current.leads_opt_out)) {
      live.leads_opt_out = paused;
      live.leads_opt_out_at = paused ? new Date().toISOString() : null;
    }
  }
  // Details shown on the page. A value the firm leaves as it is never fails a
  // check, even if it was collected before these limits existed.
  const oneLine = (key, column, limit, label) => {
    if (!has(key)) return;
    const v = line(input[key]);
    if (v === line(current[column])) return;
    if (v.length > limit) errors.push(`Keep the ${label} under ${limit} characters.`);
    else live[column] = v || null;
  };
  oneLine('contact', 'contact', EDIT_LIMITS.contact, 'contact name');
  oneLine('contactTitle', 'title', EDIT_LIMITS.title, 'contact title');
  oneLine('tagline', 'tagline', EDIT_LIMITS.tagline, 'tagline');
  oneLine('pricing', 'min_engagement', EDIT_LIMITS.pricing, 'pricing line');
  oneLine('serviceArea', 'service_area', EDIT_LIMITS.serviceArea, 'service area');

  if (has('linkedin')) {
    const v = text(input.linkedin);
    if (v !== text(current.linkedin)) {
      const url = normalizeWebsite(v);
      const host = url ? new URL(url).hostname.toLowerCase() : '';
      if (v && (!url || url.length > EDIT_LIMITS.website || !/(^|\.)linkedin\.com$/.test(host))) {
        errors.push('Please enter a LinkedIn address, such as linkedin.com/company/your-firm.');
      } else if (url !== text(current.linkedin).replace(/\/$/, '')) live.linkedin = url || null;
    }
  }
  if (has('teamSize')) {
    const v = line(input.teamSize);
    if (v !== line(current.team_size)) {
      if (v && !/^[1-9]\d{0,5}$/.test(v)) errors.push('Enter the team size as a number.');
      else live.team_size = v || null;
    }
  }
  if (has('yearFounded')) {
    const v = line(String(input.yearFounded ?? ''));
    if (v !== String(current.year_founded ?? '')) {
      const year = Number(v);
      if (v && (!/^\d{4}$/.test(v) || year < 1800 || year > new Date().getUTCFullYear())) {
        errors.push('Enter the year your firm was founded, such as 2012.');
      } else live.year_founded = v ? year : null;
    }
  }
  if (has('freeConsultation')) {
    const v = input.freeConsultation === true;
    if (v !== Boolean(current.free_consultation)) live.free_consultation = v;
  }
  for (const [key, column, label] of [
    ['languages', 'languages', 'languages'],
    ['certifications', 'certifications', 'credentials'],
  ]) {
    if (!has(key)) continue;
    const v = listFrom(input[key]);
    // Compared the way the form shows it, so an entry that holds a comma is
    // not a change by itself.
    if (same(v, listFrom((current[column] || []).join(', ')))) continue;
    if (v.length > EDIT_LIMITS.maxListItems) errors.push(`List up to ${EDIT_LIMITS.maxListItems} ${label}.`);
    else if (v.some((x) => x.length > EDIT_LIMITS.listItem)) errors.push(`Separate the ${label} with commas.`);
    else live[column] = v;
  }
  if (has('industries')) {
    // Tags without an industry page may stay or go, but not be added.
    const now = current.industries || [];
    const v = listFrom(input.industries);
    if (v.some((s) => !industrySlugs.includes(s) && !now.includes(s))) errors.push('One of the industries is not recognized.');
    else if (!same([...v].sort(), listFrom(now).sort())) live.industries = v;
  }
  if (has('team')) {
    const v = teamFrom(input.team);
    if (!same(v, teamFrom(current.team))) {
      if (v.some((m) => !m.name)) errors.push('Each team member needs a name.');
      else if (v.length > EDIT_LIMITS.maxTeam) errors.push(`List up to ${EDIT_LIMITS.maxTeam} team members.`);
      else if (v.some((m) => [m.name, m.title, m.credentials].some((x) => (x || '').length > EDIT_LIMITS.title))) {
        errors.push(`Keep each team member\u2019s details under ${EDIT_LIMITS.title} characters.`);
      } else live.team = v;
    }
  }

  if (has('name')) {
    const v = text(input.name).replace(/\s+/g, ' ');
    if (v.length < 2 || v.length > EDIT_LIMITS.name) errors.push('Please enter the firm name.');
    else if (v !== current.name) pending.push({ field: 'name', old_value: current.name, new_value: v });
  }
  if (has('city')) {
    const v = text(input.city);
    if (!citySlugs.includes(v)) errors.push('Please choose a city from the list.');
    else if (v !== current.city) pending.push({ field: 'city', old_value: current.city, new_value: v });
  }
  return { live, pending, errors };
}

/** Listing fields (not lead pausing) need the accuracy confirmation. */
export function needsConfirmation(live, pending) {
  return pending.length > 0 || Object.keys(live).some((k) => !k.startsWith('leads_opt_out'));
}
