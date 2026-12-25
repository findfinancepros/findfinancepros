import sitemap from '@/app/sitemap';
import { changedUrls, INDEXNOW_ENDPOINT, INDEXNOW_KEY } from '@/lib/indexNow';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Runs once a day (vercel.json). Vercel sends CRON_SECRET with the request;
// until that variable is set in Vercel, this route refuses and sends nothing.
export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ ok: false, error: 'CRON_SECRET is not set' }, { status: 503 });
  if (request.headers.get('authorization') !== `Bearer ${secret}`) {
    return Response.json({ ok: false }, { status: 401 });
  }
  const urlList = changedUrls(await sitemap());
  if (process.env.VERCEL_ENV !== 'production' || urlList.length === 0) {
    return Response.json({ ok: true, sent: 0, changed: urlList.length });
  }
  const res = await fetch(INDEXNOW_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: 'www.findfinancepros.com',
      key: INDEXNOW_KEY,
      keyLocation: `https://www.findfinancepros.com/${INDEXNOW_KEY}.txt`,
      urlList,
    }),
  });
  return Response.json({ ok: res.ok, status: res.status, sent: urlList.length }, { status: res.ok ? 200 : 502 });
}
