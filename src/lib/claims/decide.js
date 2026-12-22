// What happens to a claim request. Pure, so it can be tested without a database.
import { checkDomainMatch } from './domain.js';

/**
 * @param {object} p
 * @param {{ id:string, website?:string, email?:string }} p.firm
 * @param {string} p.email          claimant's verified sign-in email
 * @param {{ user_id:string, email:string }|null} p.owner  current owner, if claimed
 * @param {string} p.userId
 * @returns {{ outcome:'already_yours'|'approved'|'pending', kind:'claim'|'dispute', method:'domain_match'|'manual',
 *   reason:string, emailDomain:string, websiteDomain:string, matchesListedEmail:boolean }}
 */
export function decideClaim({ firm, email, owner, userId }) {
  const check = checkDomainMatch(email, firm.website);
  const matchesListedEmail =
    Boolean(firm.email) && String(firm.email).trim().toLowerCase() === String(email).trim().toLowerCase();
  const base = {
    emailDomain: check.emailDomain,
    websiteDomain: check.websiteDomain,
    matchesListedEmail,
    method: check.match ? 'domain_match' : 'manual',
  };
  if (owner && owner.user_id === userId) {
    return { ...base, outcome: 'already_yours', kind: 'claim', reason: '' };
  }
  if (owner) {
    return {
      ...base,
      outcome: 'pending',
      kind: 'dispute',
      reason: `This listing is already claimed by ${owner.email}.${check.match ? ' The new email matches the website domain.' : ` ${check.reason}`}`,
    };
  }
  if (check.match) return { ...base, outcome: 'approved', kind: 'claim', reason: '' };
  return { ...base, outcome: 'pending', kind: 'claim', reason: check.reason };
}
