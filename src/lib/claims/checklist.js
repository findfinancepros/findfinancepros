// What a firm can still do on its listing. Pure: used by the dashboard and by
// the email a firm gets when its claim is approved. Every reason given is
// something the site really does, so nothing here promises ranking or leads.
import { MIN_LONG_DESCRIPTION_CHARS } from '../seo.js';

/** The page shows only a logo the firm uploaded, not one collected from the web. */
export function hasOwnLogo(firm) {
  return /\/public\/firm-logos\//.test(firm?.logo_url || '');
}

/** "Team" and similar stand-ins came from our own data collection. */
function namesAPerson(contact) {
  const v = String(contact || '').trim();
  return v.length > 1 && !/^(the )?(team|office|staff|admin|info|n\/?a|firm)$/i.test(v);
}

/**
 * @param {object} firm  a row of the firms table
 * @returns {Array<{ key:string, field:string, title:string, why:string, done:boolean }>}
 *   `field` is the id of the box on the dashboard.
 */
export function listingChecklist(firm) {
  const aboutLength = String(firm?.long_description || '').trim().length;
  return [
    {
      key: 'about',
      field: 'f-about',
      title: 'Describe your firm in your own words',
      why: `We ask Google to list a page only when this text has ${MIN_LONG_DESCRIPTION_CHARS} characters or more.`,
      done: aboutLength >= MIN_LONG_DESCRIPTION_CHARS,
    },
    {
      key: 'requests',
      field: 'f-email',
      title: 'Add an email for client requests',
      why: 'Without one, matching requests cannot reach you.',
      done: Boolean(String(firm?.email || '').trim()),
    },
    {
      key: 'logo',
      field: 'f-logo',
      title: 'Upload your logo',
      why: 'Your page shows only a logo that you upload yourself.',
      done: hasOwnLogo(firm),
    },
    {
      key: 'contact',
      field: 'f-contact',
      title: 'Name a contact person',
      why: 'It shows at the top of your page, so clients know who to ask for.',
      done: namesAPerson(firm?.contact),
    },
    {
      key: 'industries',
      field: 'f-industries',
      title: 'Choose the industries you serve',
      why: 'Your firm then also shows on our page for each industry.',
      done: (firm?.industries || []).length > 0,
    },
    {
      key: 'languages',
      field: 'f-languages',
      title: 'List the languages you work in',
      why: 'They show on your page next to your contact details.',
      done: (firm?.languages || []).length > 0,
    },
  ];
}
