// Switch for the newsletter sign-up box (Vercel environment variables):
//   NEWSLETTER_BEEHIIV_FORM_ID    the id of a beehiiv subscribe form, from
//                                 beehiiv > Audience > Subscribe forms >
//                                 Get embed code (the data-beehiiv-form value).
//                                 Unset or not a valid id: no sign-up box shows.
//   NEWSLETTER_NAME               the newsletter's name shown above the box.
//                                 Default: The Adjusting Entry.
// Changing either needs a redeploy, because most pages are built ahead of time.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const BEEHIIV_LOADER_SRC = 'https://subscribe-forms.beehiiv.com/v3/loader.js';

export function newsletterConfig(env = process.env) {
  const formId = String(env.NEWSLETTER_BEEHIIV_FORM_ID || '').trim().toLowerCase();
  if (!UUID.test(formId)) return null;
  const name = String(env.NEWSLETTER_NAME || '').trim() || 'The Adjusting Entry';
  return { name, formId };
}
