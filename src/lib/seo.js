// Single source of truth for which pages we ask Google to index.
//
// Background: Google crawled all ~3,600 URLs and indexed none of them
// ("Crawled - currently not indexed"). On a young domain, a large block of
// thin, heavily-overlapping programmatic pages drags the whole site below
// Google's quality threshold. So we keep every page live for users but only
// submit the substantive ones for indexing.
//
// Both the sitemap and each page's `robots` metadata read these helpers, so a
// page can never be noindexed yet still advertised in the sitemap (a
// contradiction Google treats as a quality signal in its own right).

/** A city or city+service page needs at least this many firms to be worth indexing. */
export const MIN_FIRMS_FOR_COMBO_INDEX = 5;
export const MIN_FIRMS_FOR_CITY_INDEX = 5;

/**
 * When a city+service page would list at least this share of the city's own
 * firms, it repeats the city page. 204 of the 640 indexed combos listed exactly
 * the same firms as their city. Those redirect to the city page instead.
 */
export const COMBO_MERGE_SHARE = 0.8;

export function isComboMerged(comboCount, cityCount) {
  return cityCount > 0 && comboCount > 0 && comboCount / cityCount >= COMBO_MERGE_SHARE;
}

export function isCityIndexable(firmCount) {
  return (firmCount || 0) >= MIN_FIRMS_FOR_CITY_INDEX;
}

/** A firm profile needs a write-up at least this long to be worth indexing. */
export const MIN_LONG_DESCRIPTION_CHARS = 300;

/**
 * City+service combos below the threshold list a few firms that already
 * appear on the firm's own profile and on the parent city page, so they add no
 * information Google can't get elsewhere.
 */
export function isComboIndexable(firmCount) {
  return (firmCount || 0) >= MIN_FIRMS_FOR_COMBO_INDEX;
}

/**
 * A firm profile without a real write-up is just contact details wrapped in
 * our template — near-identical to every other unenriched profile.
 */
export function isFirmIndexable(pro) {
  const text = (pro?.longDescription || '').trim();
  return text.length >= MIN_LONG_DESCRIPTION_CHARS;
}

/**
 * A service or industry page with fewer than three firms is a near-empty
 * template.
 * Six services currently have no firms at all.
 */
export const MIN_FIRMS_FOR_CATEGORY_INDEX = 3;

export function isCategoryIndexable(firmCount) {
  return (firmCount || 0) >= MIN_FIRMS_FOR_CATEGORY_INDEX;
}

/** Firms per page on the long service, industry and all-firms listings. */
export const LISTING_PAGE_SIZE = 24;

/** Latest updated_at among some firms, as a Date (or undefined if none). */
export function latestUpdate(firms) {
  let max = 0;
  for (const f of firms || []) {
    const t = f?.updatedAt ? new Date(f.updatedAt).getTime() : 0;
    if (t > max) max = t;
  }
  return max ? new Date(max) : undefined;
}

/** Metadata spread for a page we want crawled and followed but not indexed. */
export const NOINDEX = { robots: { index: false, follow: true } };
