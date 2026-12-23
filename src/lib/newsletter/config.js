// Switch for the newsletter sign-up box (Vercel environment variables):
//   NEWSLETTER_BEEHIIV_EMBED_ID   the id of a beehiiv subscribe form, from
//                                 beehiiv > Audience > Subscribe forms > Embed.
//                                 Unset or not a valid id: no sign-up box shows.
//   NEWSLETTER_NAME               the newsletter's name shown above the box.
//                                 Default: The Adjusting Entry.
// Changing either needs a redeploy, because most pages are built ahead of time.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function newsletterConfig(env = process.env) {
  const id = String(env.NEWSLETTER_BEEHIIV_EMBED_ID || '').trim();
  if (!UUID.test(id)) return null;
  const name = String(env.NEWSLETTER_NAME || '').trim() || 'The Adjusting Entry';
  return {
    name,
    embedUrl: `https://embeds.beehiiv.com/${id.toLowerCase()}?slim=true`,
  };
}
