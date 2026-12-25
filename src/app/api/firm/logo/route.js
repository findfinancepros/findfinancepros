import { requireUser, userClient, refreshFirmPages, json } from '@/lib/claims/server';
import { db } from '@/lib/sample/client';
import { saveState } from '@/lib/sample/state';

export const runtime = 'nodejs';

const MAX_BYTES = 1024 * 1024;

/** Check the file's first bytes, not just the name or type the browser sent. */
function sniff(buf) {
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { type: 'image/png', ext: 'png' };
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { type: 'image/jpeg', ext: 'jpg' };
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    return { type: 'image/webp', ext: 'webp' };
  }
  return null;
}

// Upload a logo for the owner's firm. The file goes to the public firm-logos
// bucket through the server; the listing is then updated with the owner's own
// sign-in, so row level security and the edit log apply.
export async function POST(request) {
  const auth = await requireUser(request);
  if (auth.error) return auth.error;
  const { token, service } = auth;
  const uc = userClient(token);

  const form = await request.formData().catch(() => null);
  const slug = String(form?.get('firmSlug') || '').slice(0, 160);
  const file = form?.get('file');
  if (!file || typeof file.arrayBuffer !== 'function') return json({ ok: false, error: 'Choose an image file.' }, 400);
  if (form?.get('confirm') !== 'true') {
    return json({ ok: false, error: 'Please confirm that you have the right to use this logo.' }, 400);
  }
  if (file.size > MAX_BYTES) return json({ ok: false, error: 'The logo must be 1 MB or smaller.' }, 400);

  const { data: firm } = await uc.from('firms').select('id, slug, city').eq('slug', slug).maybeSingle();
  const { data: link } = firm
    ? await uc.from('firm_users').select('firm_id').eq('firm_id', firm.id).maybeSingle()
    : { data: null };
  if (!firm || !link) return json({ ok: false, error: 'You do not manage this listing.' }, 403);

  const buf = Buffer.from(await file.arrayBuffer());
  const kind = sniff(buf);
  if (!kind) return json({ ok: false, error: 'Use a PNG, JPG or WebP image.' }, 400);

  const path = `${firm.id}/${Date.now()}.${kind.ext}`;
  const { error: upError } = await service.storage
    .from('firm-logos')
    .upload(path, buf, { contentType: kind.type, upsert: false, cacheControl: '31536000' });
  if (upError) {
    console.error('logo upload failed', upError);
    return json({ ok: false, error: 'Could not upload the logo. Please try again.' }, 500);
  }
  const { data: pub } = service.storage.from('firm-logos').getPublicUrl(path);

  const { data: updated, error } = await uc
    .from('firms')
    .update({ logo_url: pub.publicUrl, updated_at: new Date().toISOString() })
    .eq('id', firm.id)
    .select('id');
  if (error || !updated?.length) {
    console.error('logo save failed', error);
    return json({ ok: false, error: 'Could not save the logo. Please try again.' }, 500);
  }
  await saveState(db);
  refreshFirmPages(firm);
  return json({ ok: true, logoUrl: pub.publicUrl });
}
