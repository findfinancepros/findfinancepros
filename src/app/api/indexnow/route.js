import sitemap from '@/app/sitemap';
import { changedUrls, sendUrls } from '@/lib/indexNow';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// Leaves room for three waits of a minute.
export const maxDuration = 300;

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
  const result = await sendUrls(urlList);
  console.log(`IndexNow: ${result.status} for ${urlList.length} pages after ${result.attempts} tries`);
  return Response.json({ ...result, sent: result.ok ? urlList.length : 0 }, { status: result.ok ? 200 : 502 });
}
