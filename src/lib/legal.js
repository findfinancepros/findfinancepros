/**
 * Details used across the legal pages (privacy, terms, disclaimer,
 * corrections). A value in square brackets renders highlighted as a
 * placeholder.
 *
 * The defaults marked "confirm" are proposals, not facts. Change them to
 * whatever FindFinancePros actually commits to.
 */
export const LEGAL = {
  operatorName: 'FindFinancePros',
  legalEntity: 'FPnA People Inc.',
  mailingAddress: 'Suite 1400, 18 King St E, Toronto, ON M5C 1C4, Canada',
  privacyEmail: 'fahad@findfinancepros.com',
  privacyOfficer: 'Fahad Younus, CEO',
  listingsEmail: 'fahad@findfinancepros.com',
  governingLaw: 'the Province of Ontario',
  // Site launch: first commit of the site, April 12, 2026.
  effectiveDate: 'April 12, 2026',
  // Change to the merge date when these pages go live, and on every later edit.
  lastUpdated: 'December 22, 2026',

  // Defaults to confirm.
  leadRetention: '24 months after our last contact with you',
  submissionRetention: '12 months after we decline it',
  correctionResponse: '5 business days',
  accountRecordRetention: '24 months',
};

export const isPlaceholder = (value) => typeof value === 'string' && value.startsWith('[');

export const CONSENT_KEY = 'ffp-cookie-consent';
export const CONSENT_EVENT = 'ffp:open-cookie-settings';
