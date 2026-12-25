import { serviceClient } from '@/lib/claims/server';

export const runtime = 'nodejs';

const BOT = /bot|crawl|spider|slurp|headless|preview|externalhit|webindexer|python|curl|wget|axios|node-fetch|lighthouse/i;

// Adds one to a listing's count for today. Called once per page open by the
// visitor's browser after a few seconds. Stores no visitor details. Always
// answers 204, so a counting problem never shows to a visitor.
export async function POST(request) {
  const done = new Response(null, { status: 204 });
  if (process.env.VERCEL_ENV !== 'production') return done;
  if (BOT.test(request.headers.get('user-agent') || 'bot')) return done;
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return done;

  const slug = (await request.text().catch(() => '')).trim();
  if (!/^[a-z0-9-]{2,160}$/.test(slug)) return done;
  try {
    const { error } = await serviceClient().rpc('record_firm_view', { p_slug: slug });
    if (error) console.warn('record_firm_view failed', error.message);
  } catch (err) {
    console.warn('record_firm_view failed', err?.message);
  }
  return done;
}
