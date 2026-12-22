// Structured data (schema.org JSON-LD) shared across pages.
//
// Why: AI search tools (ChatGPT search, Perplexity, Google AI Overviews,
// Claude) read a page's JSON-LD to work out what the page is about, who
// publishes it and how it relates to other pages. Every URL here uses the
// canonical www host so the same firm or page is never described under two
// different ids.
//
// Everything in these objects comes from the database or from fixed facts
// about the site. Nothing is invented: no ratings, reviews or rankings.

import { LEGAL } from './legal';

export const SITE_URL = 'https://www.findfinancepros.com';
export const SITE_NAME = 'FindFinancePros';

export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

/** Absolute URL on the canonical host for a site path ("/city/toronto"). */
export function absoluteUrl(path = '/') {
  if (!path || path === '/') return SITE_URL;
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

/**
 * Serialize JSON-LD for a <script> tag. Firm names and descriptions come from
 * the database (some from public submissions), so "<" is escaped: a value
 * containing "</script>" must not be able to end the tag early.
 */
export function serializeJsonLd(data) {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/** Site-wide: who publishes the directory, and the site itself. */
export function siteGraph() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': ORG_ID,
        name: SITE_NAME,
        url: SITE_URL,
        logo: absoluteUrl('/apple-touch-icon.png'),
        description:
          'An online directory of accounting, tax, advisory and finance firms in the United States and Canada.',
        email: LEGAL.listingsEmail,
        parentOrganization: {
          '@type': 'Organization',
          name: LEGAL.legalEntity,
          address: LEGAL.mailingAddress,
        },
        areaServed: [
          { '@type': 'Country', name: 'United States' },
          { '@type': 'Country', name: 'Canada' },
        ],
      },
      {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        name: SITE_NAME,
        url: SITE_URL,
        inLanguage: 'en',
        publisher: { '@id': ORG_ID },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };
}

/**
 * BreadcrumbList from [{ name, path }]. The last crumb is the current page;
 * it gets an item URL too when a path is given.
 */
export function breadcrumbList(crumbs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      ...(c.path ? { item: absoluteUrl(c.path) } : {}),
    })),
  };
}

/**
 * A directory listing page (city, service, industry, city+service): the
 * CollectionPage, its breadcrumbs and the ItemList of firms on it, linked by
 * id so a reader can tell the list belongs to this page on this site.
 */
export function collectionPage({ path, name, description, items, numberOfItems, dateModified, crumbs }) {
  const url = absoluteUrl(path);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${url}#webpage`,
        url,
        name,
        ...(description ? { description } : {}),
        isPartOf: { '@id': WEBSITE_ID },
        publisher: { '@id': ORG_ID },
        inLanguage: 'en',
        ...(dateModified ? { dateModified: new Date(dateModified).toISOString() } : {}),
        mainEntity: { '@id': `${url}#list` },
        ...(crumbs ? { breadcrumb: { '@id': `${url}#breadcrumb` } } : {}),
      },
      {
        '@type': 'ItemList',
        '@id': `${url}#list`,
        name,
        numberOfItems,
        itemListElement: items,
      },
      ...(crumbs ? [{ ...breadcrumbList(crumbs), '@context': undefined, '@id': `${url}#breadcrumb` }] : []),
    ],
  };
}

/** One ListItem for a firm in a listing. */
export function firmListItem(p, position, areaServed) {
  return {
    '@type': 'ListItem',
    position,
    url: absoluteUrl(`/professional/${p.slug}`),
    item: {
      '@type': 'AccountingService',
      '@id': absoluteUrl(`/professional/${p.slug}#firm`),
      name: p.name,
      ...(p.description ? { description: p.description } : {}),
      ...(areaServed ? { areaServed } : {}),
    },
  };
}
