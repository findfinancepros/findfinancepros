// Check a firm owner's edits. Pure, so it can be tested without a database.
import { isValidEmail } from '../leadRouting/match.js';

export const EDIT_LIMITS = { summary: 500, about: 3000, phone: 40, website: 300, name: 160, maxServices: 12 };

function text(v) {
  return typeof v === 'string' ? v.replace(/\u0000/g, '').trim() : '';
}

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
 * @param {{ serviceSlugs:string[], citySlugs:string[] }} ref
 * @returns {{ live:object, pending:Array<{field:string, old_value:string, new_value:string}>, errors:string[] }}
 */
export function checkEdits(input, current, { serviceSlugs, citySlugs }) {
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
