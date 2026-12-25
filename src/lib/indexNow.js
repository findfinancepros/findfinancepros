// IndexNow tells Bing (and the other engines that share it) which pages
// changed, so they don't have to guess. Google does not use it.
// The key is public by design: it proves the site sent the list, by matching
// the file at /cc549ae8dcfcfca08f5931a294ff2dc5.txt.
export const INDEXNOW_KEY = 'cc549ae8dcfcfca08f5931a294ff2dc5';
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';

const HOUR = 3600 * 1000;

// Blog dates carry no time, so they arrive as midnight UTC. Read as the start
// of the day, a post published in the evening is already too old for the next
// morning's run. Read as the end of the day, it goes out once, the morning
// after its date.
function changedAt(lastModified) {
  const t = new Date(lastModified).getTime();
  return t % (24 * HOUR) === 0 ? t + 24 * HOUR : t;
}

/** Sitemap entries changed in the last `hours`, newest first. */
export function changedUrls(entries, now = Date.now(), hours = 25) {
  const since = now - hours * HOUR;
  return entries
    .filter((e) => e.lastModified)
    .map((e) => ({ url: e.url, at: changedAt(e.lastModified) }))
    .filter((e) => e.at >= since && e.at <= now)
    .sort((a, b) => b.at - a.at)
    .map((e) => e.url)
    .slice(0, 10000);
}
