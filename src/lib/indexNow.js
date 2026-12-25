// IndexNow tells Bing (and the other engines that share it) which pages
// changed, so they don't have to guess. Google does not use it.
// The key is public by design: it proves the site sent the list, by matching
// the file at /cc549ae8dcfcfca08f5931a294ff2dc5.txt.
export const INDEXNOW_KEY = 'cc549ae8dcfcfca08f5931a294ff2dc5';
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';

/** Sitemap entries changed in the last `hours`, newest first. */
export function changedUrls(entries, now = Date.now(), hours = 25) {
  const since = now - hours * 3600 * 1000;
  return entries
    .filter((e) => e.lastModified && new Date(e.lastModified).getTime() >= since)
    .sort((a, b) => new Date(b.lastModified) - new Date(a.lastModified))
    .map((e) => e.url)
    .slice(0, 10000);
}
