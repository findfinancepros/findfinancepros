// IndexNow tells Bing (and the other engines that share it) which pages
// changed, so they don't have to guess. Google does not use it.
// The key is public by design: it proves the site sent the list, by matching
// the file at /cc549ae8dcfcfca08f5931a294ff2dc5.txt.
export const INDEXNOW_KEY = 'cc549ae8dcfcfca08f5931a294ff2dc5';
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';

const HOUR = 3600 * 1000;

// The run of December 26, 2026 was refused: Bing checks a new key only after
// its first use, and answers 403 until it has read the key file. A run looks
// back 25 hours, so those pages would never be sent again. The run on this
// one day looks back to where the refused run started.
export const CATCH_UP = { day: '2026-12-27', from: '2026-12-25T08:30:00Z' };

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
  const isCatchUp = new Date(now).toISOString().slice(0, 10) === CATCH_UP.day;
  const since = isCatchUp ? new Date(CATCH_UP.from).getTime() : now - hours * HOUR;
  return entries
    .filter((e) => e.lastModified)
    .map((e) => ({ url: e.url, at: changedAt(e.lastModified) }))
    .filter((e) => e.at >= since && e.at <= now)
    .sort((a, b) => b.at - a.at)
    .map((e) => e.url)
    .slice(0, 10000);
}

// Worth another try: the key is still being checked, too many requests, or a
// fault on their side. Any other refusal would only be refused again.
function canRetry(status, body) {
  return (status === 403 && body.includes('SiteVerificationNotCompleted')) || status === 429 || status >= 500;
}

/** Sends the list, trying again once a minute while a retry can help. */
export async function sendUrls(urlList, { tries = 4, wait = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  let result;
  for (let attempt = 1; attempt <= tries; attempt++) {
    if (attempt > 1) await wait(60 * 1000);
    let status = 0;
    let body = '';
    try {
      const res = await fetch(INDEXNOW_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({
          host: 'www.findfinancepros.com',
          key: INDEXNOW_KEY,
          keyLocation: `https://www.findfinancepros.com/${INDEXNOW_KEY}.txt`,
          urlList,
        }),
        signal: AbortSignal.timeout(15 * 1000),
      });
      status = res.status;
      body = (await res.text()).slice(0, 500);
      result = { ok: res.ok, status, attempts: attempt };
    } catch (error) {
      body = String(error);
      result = { ok: false, status, attempts: attempt };
    }
    if (result.ok) return result;
    // The reason is only in the answer's text, so keep it in the logs.
    console.error(`IndexNow try ${attempt}: ${status} for ${urlList.length} pages. ${body}`);
    if (status !== 0 && !canRetry(status, body)) return result;
  }
  return result;
}
