// Checks the daily Bing alert without sending anything.
// Run: node scripts/test-indexnow.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/lib/indexNow.js', import.meta.url), 'utf8');
const { changedUrls, sendUrls, CATCH_UP, INDEXNOW_KEY } = await import(
  `data:text/javascript,${encodeURIComponent(source)}`
);
const PENDING = JSON.stringify({ errorCode: 'SiteVerificationNotCompleted' });
let calls, waits;
console.error = () => {};
function answers(...list) {
  calls = [];
  waits = [];
  globalThis.fetch = async (url, init) => {
    calls.push(JSON.parse(init.body));
    const [status, body] = list[Math.min(calls.length, list.length) - 1];
    if (status === 0) throw new Error('network');
    return new Response(status === 204 ? null : body || '', { status });
  };
}
const wait = async (ms) => waits.push(ms);
const send = () => sendUrls(['https://www.findfinancepros.com/a'], { wait });

answers([200]);
assert.deepEqual(await send(), { ok: true, status: 200, attempts: 1 });
assert.equal(calls[0].key, INDEXNOW_KEY);
assert.equal(waits.length, 0);

answers([202]);
assert.equal((await send()).ok, true);

answers([403, PENDING], [403, PENDING], [200]);
assert.deepEqual(await send(), { ok: true, status: 200, attempts: 3 });
assert.deepEqual(waits, [60000, 60000]);

answers([403, PENDING]);
assert.deepEqual(await send(), { ok: false, status: 403, attempts: 4 });

answers([403, '{"errorCode":"UserForbiddedToAccessSite"}']);
assert.deepEqual(await send(), { ok: false, status: 403, attempts: 1 });

answers([422]);
assert.equal((await send()).attempts, 1);

answers([0], [503], [429], [200]);
assert.deepEqual(await send(), { ok: true, status: 200, attempts: 4 });

// The catch-up day reaches back to the refused run; the day after doesn't.
const run = (day) => new Date(`${day}T09:30:15Z`).getTime();
const next = new Date(run(CATCH_UP.day) + 86400000).toISOString().slice(0, 10);
const entries = [
  { url: 'before', lastModified: new Date('2026-12-25T08:00:00Z') },
  { url: 'missed', lastModified: new Date('2026-12-25T20:36:00Z') },
  { url: 'today', lastModified: new Date(run(CATCH_UP.day) - 3 * 3600000) },
  { url: 'undated' },
];
assert.deepEqual(changedUrls(entries, run(CATCH_UP.day)), ['today', 'missed']);
assert.deepEqual(changedUrls(entries, run(next)), []);
console.log('All Bing alert checks pass');
