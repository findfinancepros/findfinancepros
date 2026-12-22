/**
 * Details used across the legal pages (privacy, terms, disclaimer,
 * corrections). Fill in every value in square brackets before these pages
 * go live: until then they render highlighted so they're easy to spot.
 *
 * The defaults marked "confirm" are proposals, not facts. Change them to
 * whatever FindFinancePros actually commits to.
 */
export const LEGAL = {
  operatorName: 'FindFinancePros',
  legalEntity: '[LEGAL ENTITY NAME]',
  mailingAddress: '[MAILING ADDRESS]',
  privacyEmail: '[PRIVACY CONTACT EMAIL]',
  privacyOfficer: '[NAME AND TITLE OF PERSON RESPONSIBLE FOR PRIVACY]',
  listingsEmail: '[LISTINGS CONTACT EMAIL]',
  governingLaw: '[PROVINCE OR STATE WHOSE LAWS GOVERN THE TERMS]',
  effectiveDate: '[EFFECTIVE DATE]',

  // Defaults to confirm.
  leadRetention: '24 months after our last contact with you',
  submissionRetention: '12 months after we decline it',
  correctionResponse: '5 business days',
};

export const isPlaceholder = (value) => typeof value === 'string' && value.startsWith('[');

export const CONSENT_KEY = 'ffp-cookie-consent';
export const CONSENT_EVENT = 'ffp:open-cookie-settings';
