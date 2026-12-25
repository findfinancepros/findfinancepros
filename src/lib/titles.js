// Page titles and headings in the words business owners search for.
// Kept in one place so a page's <title>, heading and links agree.

const REGION_CODES = {
  Alberta: 'AB', 'British Columbia': 'BC', Manitoba: 'MB', 'New Brunswick': 'NB',
  'Newfoundland and Labrador': 'NL', 'Northwest Territories': 'NT', 'Nova Scotia': 'NS', Nunavut: 'NU',
  Ontario: 'ON', 'Prince Edward Island': 'PE', Quebec: 'QC', Saskatchewan: 'SK', Yukon: 'YT',
  Alabama: 'AL', Alaska: 'AK', Arizona: 'AZ', Arkansas: 'AR', California: 'CA', Colorado: 'CO',
  Connecticut: 'CT', Delaware: 'DE', 'District of Columbia': 'DC', Florida: 'FL', Georgia: 'GA',
  Hawaii: 'HI', Idaho: 'ID', Illinois: 'IL', Indiana: 'IN', Iowa: 'IA', Kansas: 'KS', Kentucky: 'KY',
  Louisiana: 'LA', Maine: 'ME', Maryland: 'MD', Massachusetts: 'MA', Michigan: 'MI', Minnesota: 'MN',
  Mississippi: 'MS', Missouri: 'MO', Montana: 'MT', Nebraska: 'NE', Nevada: 'NV', 'New Hampshire': 'NH',
  'New Jersey': 'NJ', 'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC', 'North Dakota': 'ND',
  Ohio: 'OH', Oklahoma: 'OK', Oregon: 'OR', Pennsylvania: 'PA', 'Rhode Island': 'RI',
  'South Carolina': 'SC', 'South Dakota': 'SD', Tennessee: 'TN', Texas: 'TX', Utah: 'UT', Vermont: 'VT',
  Virginia: 'VA', Washington: 'WA', 'West Virginia': 'WV', Wisconsin: 'WI', Wyoming: 'WY',
};

/** "Ontario" -> "ON". Unknown names are returned unchanged. */
export function regionCode(province) {
  return REGION_CODES[province] || province || '';
}

// Google shows roughly the first 60 characters of a title.
export const MAX_TITLE = 60;
const BRAND = ' | FindFinancePros';

/**
 * Metadata `title` for a page: adds the site name only where it fits, so a
 * long title isn't cut off in search results to make room for our own name.
 */
export function pageTitle(text) {
  return { absolute: text.length + BRAND.length <= MAX_TITLE ? `${text}${BRAND}` : text };
}

// Plural noun for the firms offering each service.
const SERVICE_FIRMS = {
  'tax-advisory': 'Tax Accounting Firms',
  bookkeeping: 'Bookkeeping Firms',
  'fractional-cfo': 'Fractional CFO Firms',
  'controller-services': 'Controller Services',
  'fpa-consulting': 'FP&A Consultants',
  'audit-assurance': 'Audit and Assurance Firms',
  advisory: 'Business Advisory Firms',
  'quality-of-earnings': 'Quality of Earnings Firms',
  'power-bi-automation': 'Power BI and Finance Automation Firms',
  'business-valuation': 'Business Valuation Firms',
  'cfo-search': 'CFO Search Firms',
};

export function serviceFirms(service) {
  return SERVICE_FIRMS[service.slug] || `${service.label} Firms`;
}

// Short names, for a firm's own page title.
const SERVICE_SHORT = {
  'tax-advisory': 'Tax',
  bookkeeping: 'Bookkeeping',
  'fractional-cfo': 'Fractional CFO',
  'controller-services': 'Controller',
  'fpa-consulting': 'FP&A',
  'audit-assurance': 'Audit',
  advisory: 'Advisory',
  'quality-of-earnings': 'Quality of Earnings',
  'power-bi-automation': 'Power BI',
  'business-valuation': 'Valuation',
  'cfo-search': 'CFO Search',
};

function joinList(items) {
  if (items.length < 2) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** "SK Financial CPA: Tax, Bookkeeping and Audit in Tampa, FL", as long as it fits. */
export function firmTitle(pro) {
  const place = `${pro.cityLabel}, ${regionCode(pro.province)}`;
  const services = (pro.serviceLabels || []).map((s) => SERVICE_SHORT[s.slug] || s.label).slice(0, 3);
  for (let n = services.length; n > 0; n -= 1) {
    const t = `${pro.name}: ${joinList(services.slice(0, n))} in ${place}`;
    if (t.length <= MAX_TITLE) return t;
  }
  return `${pro.name}, ${place}`;
}

/**
 * Meta description from running text: whole sentences where they fit, and
 * otherwise a cut at a word with an ellipsis.
 */
export function metaFromText(text, max = 155) {
  const t = String(text || '')
    .replace(/\s+/g, ' ')
    .replace(/([.!?])\s*\.(?=\s|$)/g, '$1')
    .trim();
  if (t.length <= max) return t;
  const head = t.slice(0, max + 1);
  const end = Math.max(head.lastIndexOf('. '), head.lastIndexOf('! '), head.lastIndexOf('? '));
  if (end >= 90) return head.slice(0, end + 1);
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:]$/, '')}…`;
}
