'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import EmailCodeSignIn from './EmailCodeSignIn';
import { useFirmSession, signOut } from './useFirmSession';
import { firmApi } from '@/lib/supabaseBrowser';
import { EDIT_LIMITS } from '@/lib/claims/validate';
import { listingChecklist, hasOwnLogo } from '@/lib/claims/checklist';
import { industryChips } from '@/lib/industries';
import { MIN_LONG_DESCRIPTION_CHARS } from '@/lib/seo';
import { inputCls, labelCls, btnCls, btnQuietCls, cardCls, Notice, fmtDate } from './ui';

const ACTION_LABELS = {
  edit: 'Listing updated',
  leads_paused_changed: 'Client requests paused or resumed',
  claim_approved: 'Claim approved',
  claim_submitted: 'Claim submitted',
  dispute_opened: 'Claim submitted for review',
  change_requested: 'Name or city change requested',
  change_approved: 'Name or city change approved',
  change_rejected: 'Name or city change not approved',
  owner_removed: 'Owner removed',
  claim_rejected: 'Claim not approved',
};

// Names for the edited columns in "Recent activity".
const FIELD_LABELS = {
  description: 'short summary',
  long_description: 'about your firm',
  logo_url: 'logo',
  leads_opt_out: 'client requests',
  contact: 'contact name',
  title: 'contact title',
  min_engagement: 'pricing',
  service_area: 'area served',
  linkedin: 'LinkedIn',
  team_size: 'team size',
  year_founded: 'year founded',
  free_consultation: 'free consultation',
  certifications: 'credentials',
};

// A small number early on says little about a listing, so the count shows once
// a page has been opened this many times in 30 days.
const MIN_VIEWS_SHOWN = 10;

function formFromFirm(f) {
  return {
    name: f.name || '',
    city: f.city || '',
    description: f.description || '',
    about: f.long_description || '',
    services: f.services || [],
    phone: f.phone || '',
    email: f.email || '',
    website: f.website || '',
    contact: f.contact || '',
    contactTitle: f.title || '',
    tagline: f.tagline || '',
    pricing: f.min_engagement || '',
    serviceArea: f.service_area || '',
    linkedin: f.linkedin || '',
    teamSize: f.team_size || '',
    yearFounded: f.year_founded ? String(f.year_founded) : '',
    freeConsultation: f.free_consultation === true,
    languages: (f.languages || []).join(', '),
    certifications: (f.certifications || []).join(', '),
    industries: f.industries || [],
    team: (f.team || []).map((m) => ({ name: m?.name || '', title: m?.title || '', credentials: m?.credentials || '' })),
  };
}

export default function FirmDashboard() {
  const session = useFirmSession();
  const router = useRouter();
  const params = useSearchParams();
  const wanted = params.get('firm') || '';
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    setLoadError('');
    try {
      const out = await firmApi(`/api/firm${wanted ? `?firm=${encodeURIComponent(wanted)}` : ''}`);
      setData(out);
    } catch (err) {
      setLoadError(err.message);
    }
  }, [wanted]);

  useEffect(() => {
    if (session) load();
    else setData(null);
  }, [session, load]);

  if (session === undefined) return <p className="text-brand-500 text-sm">Loading...</p>;
  if (!session) {
    return (
      <div className={`${cardCls} max-w-xl`}>
        <h2 className="font-display text-2xl text-brand-950 mb-2">Sign in to manage your listing</h2>
        <EmailCodeSignIn intro="Use the email address you claimed your listing with." />
        <p className="text-xs text-brand-500 mt-5">
          Not claimed yet? Open your firm&rsquo;s page on FindFinancePros and choose &ldquo;Claim this listing&rdquo;.
        </p>
      </div>
    );
  }
  if (loadError) return <Notice tone="error">{loadError}</Notice>;
  if (!data) return <p className="text-brand-500 text-sm">Loading your listing...</p>;

  const header = (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
      <p className="text-sm text-brand-600">
        Signed in as <strong>{data.email}</strong>
        {data.isAdmin && (
          <>
            {' '}· <Link href="/admin" className="underline">Admin</Link>
          </>
        )}
      </p>
      <button type="button" onClick={signOut} className={btnQuietCls}>Sign out</button>
    </div>
  );

  if (!data.firm) {
    return (
      <div>
        {header}
        <div className={cardCls}>
          <h2 className="font-display text-2xl text-brand-950 mb-3">No listing yet</h2>
          {data.claims.length ? (
            <ul className="space-y-2 text-sm text-brand-800 mb-4">
              {data.claims.map((c) => (
                <li key={c.id}>
                  {c.firm?.name || 'A listing'}: {c.status === 'pending' ? 'waiting for our review' : c.status === 'rejected' ? 'not approved' : c.status}
                  {c.review_note ? ` (${c.review_note})` : ''}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-brand-700 text-sm mb-4">This email does not manage a listing yet.</p>
          )}
          <p className="text-brand-700 text-sm">
            Find your firm with the search at the top of the page, open its listing and choose &ldquo;Claim this listing&rdquo;.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {header}
      <Dashboard data={data} reload={load} onPick={(slug) => router.push(`/dashboard?firm=${slug}`)} />
    </div>
  );
}

function Dashboard({ data, reload, onPick }) {
  const { firm, leads, changes, log, services, cities, industries } = data;
  const [form, setForm] = useState(() => formFromFirm(firm));
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pauseBusy, setPauseBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    setForm(formFromFirm(firm));
    setConfirm(false);
  }, [firm]);

  const pendingByField = useMemo(
    () => Object.fromEntries(changes.filter((c) => c.status === 'pending').map((c) => [c.field, c])),
    [changes]
  );
  const cityName = (slug) => {
    const c = cities.find((x) => x.slug === slug);
    return c ? `${c.label}, ${c.province}` : slug;
  };

  async function save(e) {
    e.preventDefault();
    setMsg(null);
    setBusy(true);
    try {
      const out = await firmApi('/api/firm', { method: 'PATCH', body: { firmSlug: firm.slug, changes: form, confirm } });
      const parts = [];
      if (out.saved.length) parts.push('Your changes are live on your page. City and service lists can take up to an hour.');
      if (out.pending.length) parts.push(`Your ${out.pending.join(' and ')} change will show once our team approves it.`);
      setMsg({ tone: 'ok', text: parts.join(' ') || 'Nothing changed.' });
      await reload();
    } catch (err) {
      setMsg({ tone: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function togglePause() {
    setMsg(null);
    setPauseBusy(true);
    try {
      await firmApi('/api/firm', { method: 'PATCH', body: { firmSlug: firm.slug, changes: { leadsPaused: !firm.leads_opt_out } } });
      await reload();
    } catch (err) {
      setMsg({ tone: 'error', text: err.message });
    } finally {
      setPauseBusy(false);
    }
  }

  const toggleIn = (key) => (slug) =>
    setForm((f) => ({ ...f, [key]: f[key].includes(slug) ? f[key].filter((s) => s !== slug) : [...f[key], slug] }));
  const toggleService = toggleIn('services');

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl text-brand-950">{firm.name}</h2>
          <p className="text-brand-600 text-sm">{firm.city_label}, {firm.province}</p>
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          {data.firms.length > 1 && (
            <select value={firm.slug} onChange={(e) => onPick(e.target.value)} className={`${inputCls} w-auto`}>
              {data.firms.map((f) => (
                <option key={f.slug} value={f.slug}>{f.name}</option>
              ))}
            </select>
          )}
          <Link href={`/professional/${firm.slug}`} className={btnQuietCls} target="_blank">View your listing</Link>
        </div>
      </div>

      {/* How often the listing was opened. Hidden until counting has started. */}
      <Checklist firm={firm} />

      {typeof data.views30 === 'number' && (
        <div className={`${cardCls} flex flex-wrap items-center justify-between gap-4`}>
          <div>
            <h3 className="font-display text-xl text-brand-950">Listing views</h3>
            <p className="text-brand-700 text-sm">
              Times your page was opened in the last 30 days. Known bots are left out.
            </p>
          </div>
          {data.views30 >= MIN_VIEWS_SHOWN ? (
            <p className="font-display text-3xl text-brand-900">{data.views30.toLocaleString('en-US')}</p>
          ) : (
            <p className="text-brand-700 text-sm">
              The number shows here once your page has been opened {MIN_VIEWS_SHOWN} times.
            </p>
          )}
        </div>
      )}

      {/* Client requests on or off */}
      <div className={`${cardCls} flex flex-wrap items-center justify-between gap-4`}>
        <div>
          <h3 className="font-display text-xl text-brand-950">Client requests</h3>
          <p className="text-brand-700 text-sm">
            {firm.leads_opt_out
              ? 'Paused. We will not send you new client requests until you resume them.'
              : 'On. We send you matching client requests by email.'}
          </p>
        </div>
        <button type="button" onClick={togglePause} disabled={pauseBusy} className={btnQuietCls}>
          {firm.leads_opt_out ? 'Resume requests' : 'Pause requests'}
        </button>
      </div>

      {/* Listing editor */}
      <form onSubmit={save} className={`${cardCls} space-y-5`}>
        <div>
          <h3 className="font-display text-xl text-brand-950">Your listing</h3>
          <p className="text-brand-600 text-sm">Most changes go live right away. A new name or city shows once our team approves it.</p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="f-name" className={labelCls}>Firm name</label>
            <input id="f-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} />
            {pendingByField.name && (
              <p className="text-xs text-warm-700 mt-1">Waiting for review: {pendingByField.name.new_value}</p>
            )}
          </div>
          <div>
            <label htmlFor="f-city" className={labelCls}>City</label>
            <select id="f-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inputCls}>
              {cities.map((c) => (
                <option key={c.slug} value={c.slug}>{c.label}, {c.province}</option>
              ))}
            </select>
            {pendingByField.city && (
              <p className="text-xs text-warm-700 mt-1">Waiting for review: {cityName(pendingByField.city.new_value)}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="f-about" className={labelCls}>About your firm</label>
          <textarea
            id="f-about"
            rows={12}
            maxLength={EDIT_LIMITS.about}
            value={form.about}
            onChange={(e) => setForm({ ...form, about: e.target.value })}
            className={inputCls}
          />
          <p className="text-xs text-brand-500 mt-1">
            The main text on your page, shown exactly as you write it. {form.about.length.toLocaleString('en-US')} of{' '}
            {EDIT_LIMITS.about.toLocaleString('en-US')} characters.
          </p>
          {form.about.trim().length < MIN_LONG_DESCRIPTION_CHARS && (
            <p className="text-xs text-warm-700 mt-1">
              {form.about.trim() ? '' : 'While this is empty, your page shows the short summary. '}
              Write at least {MIN_LONG_DESCRIPTION_CHARS} characters if you want Google to be able to list your page.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="f-desc" className={labelCls}>Short summary</label>
          <textarea
            id="f-desc"
            rows={3}
            maxLength={EDIT_LIMITS.summary}
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className={inputCls}
          />
          <p className="text-xs text-brand-500 mt-1">
            Shown under your name in city and service lists, which fit about two lines. {form.description.length} of{' '}
            {EDIT_LIMITS.summary} characters.
          </p>
        </div>

        <fieldset>
          <legend className={labelCls}>Services (up to 12)</legend>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-1">
            {services.map((s) => (
              <label key={s.slug} className="flex items-center gap-2 text-sm text-brand-800">
                <input type="checkbox" checked={form.services.includes(s.slug)} onChange={() => toggleService(s.slug)} />
                {s.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="f-phone" className={labelCls}>Phone</label>
            <input id="f-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label htmlFor="f-email" className={labelCls}>Email for clients and requests</label>
            <input id="f-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label htmlFor="f-web" className={labelCls}>Website</label>
            <input id="f-web" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className={inputCls} />
          </div>
        </div>

        <PageDetails firm={firm} form={form} setForm={setForm} industries={industries} onIndustry={toggleIn('industries')} />

        <label className="flex items-start gap-3 text-sm text-brand-800">
          <input type="checkbox" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} className="mt-1" />
          <span>
            These details are accurate, and I am authorized to update this listing (see the{' '}
            <Link href="/terms#firm-listings" className="underline">Terms of Use</Link>).
          </span>
        </label>
        {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
        <button type="submit" disabled={busy || !confirm} className={btnCls}>{busy ? 'Saving...' : 'Save changes'}</button>
      </form>

      <LogoCard firm={firm} reload={reload} />

      {/* Requests received */}
      <div className={cardCls}>
        <h3 className="font-display text-xl text-brand-950 mb-1">Requests sent to you</h3>
        <p className="text-brand-600 text-sm mb-4">Client requests from Get Matched and introduction requests from your listing.</p>
        {leads.length === 0 ? (
          <p className="text-brand-700 text-sm">No requests yet. We send each one to up to three firms that match its city and services. New ones reach you by
            email and show here.</p>
        ) : (
          <div className="space-y-3">
            {leads.map((l) => (
              <div key={l.id} className="border border-brand-100 rounded-lg p-4 text-sm">
                <div className="flex flex-wrap justify-between gap-2 mb-2">
                  <p className="font-medium text-brand-950">
                    {l.name || 'Name not given'}
                    {l.company ? ` · ${l.company}` : ''}
                    {l.test && <span className="ml-2 text-xs bg-warm-100 text-warm-800 px-2 py-0.5 rounded-full">Test</span>}
                  </p>
                  <p className="text-brand-500">{fmtDate(l.sent_at)} · {l.source === 'introduction' ? 'Introduction' : 'Get Matched'}</p>
                </div>
                <p className="text-brand-700">
                  <a href={`mailto:${l.email}`} className="underline">{l.email}</a>
                  {l.phone ? ` · ${l.phone}` : ''}
                  {l.city ? ` · ${l.city.replace(/-/g, ' ')}` : ''}
                </p>
                {l.services_needed?.length > 0 && (
                  <p className="text-brand-600 mt-1">Services: {l.services_needed.join(', ').replace(/-/g, ' ')}</p>
                )}
                {l.message && <p className="text-brand-800 mt-2 whitespace-pre-wrap">{l.message}</p>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Premium placeholders: no billing yet */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className={cardCls}>
          <h3 className="font-display text-xl text-brand-950 mb-2">Team members</h3>
          <p className="text-brand-700 text-sm mb-3">
            Each free listing has one login. Adding teammates will be part of a premium listing.
          </p>
          <span className="text-xs bg-brand-50 text-brand-700 border border-brand-100 px-3 py-1 rounded-full">Coming soon</span>
        </div>
        <div className={cardCls}>
          <h3 className="font-display text-xl text-brand-950 mb-2">Upgrade your listing</h3>
          <p className="text-brand-700 text-sm mb-3">
            Premium options, such as higher placement and a verified badge, are on the way.
          </p>
          <span className="text-xs bg-brand-50 text-brand-700 border border-brand-100 px-3 py-1 rounded-full">Coming soon</span>
        </div>
      </div>

      {log.length > 0 && (
        <div className={cardCls}>
          <h3 className="font-display text-xl text-brand-950 mb-3">Recent activity</h3>
          <ul className="space-y-1 text-sm text-brand-700">
            {log.map((e) => (
              <li key={e.id}>
                {fmtDate(e.created_at)}: {ACTION_LABELS[e.action] || e.action}
                {e.action === 'edit' && e.changes ? ` (${Object.keys(e.changes).map((k) => FIELD_LABELS[k] || k).join(', ')})` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** What the listing still lacks. Each line jumps to its box below. */
function Checklist({ firm }) {
  const items = listingChecklist(firm);
  const done = items.filter((i) => i.done).length;
  if (done === items.length) {
    return (
      <Notice tone="ok">
        Your listing has everything on our list. Update it here whenever something at your firm changes.
      </Notice>
    );
  }
  return (
    <div className={cardCls}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
        <h3 className="font-display text-xl text-brand-950">Finish your listing</h3>
        <p className="text-brand-600 text-sm">
          {done} of {items.length} done
        </p>
      </div>
      <ul className="divide-y divide-brand-100">
        {[...items].sort((a, b) => a.done - b.done).map((i) => (
          <li key={i.key} className="py-3 flex gap-3 text-sm">
            <span
              aria-hidden="true"
              className={`mt-0.5 w-5 h-5 shrink-0 rounded-full border flex items-center justify-center text-xs ${
                i.done ? 'bg-brand-600 border-brand-600 text-white' : 'border-brand-300'
              }`}
            >
              {i.done ? '\u2713' : ''}
            </span>
            {i.done ? (
              <p className="text-brand-500">
                {i.title}
                <span className="sr-only"> (done)</span>
              </p>
            ) : (
              <div>
                <a href={`#${i.field}`} className="font-medium text-brand-900 underline">
                  {i.title}
                </a>
                <p className="text-brand-700">{i.why}</p>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The other details the public page shows. All of them can be left empty. */
function PageDetails({ firm, form, setForm, industries, onIndustry }) {
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const field = (id, key, label, hint, props = {}) => (
    <div>
      <label htmlFor={id} className={labelCls}>{label}</label>
      <input id={id} value={form[key]} onChange={set(key)} className={inputCls} {...props} />
      {hint && <p className="text-xs text-brand-500 mt-1">{hint}</p>}
    </div>
  );
  // Industries with a page, then any other tag the listing already has.
  const known = new Set(industries.map((i) => i.slug));
  const options = [
    ...industries,
    ...(firm.industries || [])
      .filter((s) => !known.has(s))
      .map((slug) => ({ slug, label: industryChips([slug], [])[0]?.label || slug })),
  ];

  const setMember = (n, key, value) =>
    setForm({ ...form, team: form.team.map((m, i) => (i === n ? { ...m, [key]: value } : m)) });

  return (
    <div className="border-t border-brand-100 pt-6 space-y-5">
      <div>
        <h3 className="font-display text-xl text-brand-950">More on your page</h3>
        <p className="text-brand-600 text-sm">
          Some of this may have come from your website before you claimed the listing. Correct it, or empty a box to take
          the detail off your page.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {field('f-contact', 'contact', 'Contact person')}
        {field('f-contact-title', 'contactTitle', 'Their title', null, { placeholder: 'Managing partner' })}
      </div>
      {field('f-tagline', 'tagline', 'Tagline', 'One line under your name at the top of your page.', { maxLength: EDIT_LIMITS.tagline })}

      <fieldset id="f-industries" className="scroll-mt-24">
        <legend className={labelCls}>Industries you serve</legend>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-1">
          {options.map((i) => (
            <label key={i.slug} className="flex items-center gap-2 text-sm text-brand-800">
              <input type="checkbox" checked={form.industries.includes(i.slug)} onChange={() => onIndustry(i.slug)} />
              {i.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid sm:grid-cols-2 gap-4">
        {field('f-languages', 'languages', 'Languages', 'Separate them with commas.', { placeholder: 'English, Spanish' })}
        {field('f-certs', 'certifications', 'Credentials', 'Separate them with commas.', { placeholder: 'CPA, QuickBooks ProAdvisor' })}
        {field('f-pricing', 'pricing', 'Pricing', 'For example, bookkeeping from $400 a month.', { maxLength: EDIT_LIMITS.pricing })}
        {field('f-area', 'serviceArea', 'Area you serve', null, { maxLength: EDIT_LIMITS.serviceArea })}
        {field('f-size', 'teamSize', 'Team size', 'A number. Your page shows it with a plus sign.', { inputMode: 'numeric' })}
        {field('f-year', 'yearFounded', 'Year founded', null, { inputMode: 'numeric' })}
        {field('f-linkedin', 'linkedin', 'LinkedIn page')}
      </div>
      <label className="flex items-center gap-2 text-sm text-brand-800">
        <input
          type="checkbox"
          checked={form.freeConsultation}
          onChange={(e) => setForm({ ...form, freeConsultation: e.target.checked })}
        />
        We offer a free first consultation
      </label>

      <fieldset>
        <legend className={labelCls}>Team shown on your page</legend>
        <div className="space-y-3">
          {form.team.map((m, n) => (
            <div key={n} className="grid sm:grid-cols-[1fr_1fr_1fr_auto] gap-2 items-center">
              {[['name', 'Name'], ['title', 'Title'], ['credentials', 'Credentials']].map(([key, label]) => (
                <input
                  key={key}
                  aria-label={`${label}, team member ${n + 1}`}
                  placeholder={label}
                  value={m[key]}
                  onChange={(e) => setMember(n, key, e.target.value)}
                  className={inputCls}
                />
              ))}
              <button
                type="button"
                onClick={() => setForm({ ...form, team: form.team.filter((_, i) => i !== n) })}
                className={btnQuietCls}
              >
                Remove
              </button>
            </div>
          ))}
          {form.team.length < EDIT_LIMITS.maxTeam && (
            <button
              type="button"
              onClick={() => setForm({ ...form, team: [...form.team, { name: '', title: '', credentials: '' }] })}
              className={btnQuietCls}
            >
              Add a person
            </button>
          )}
        </div>
      </fieldset>
    </div>
  );
}

function LogoCard({ firm, reload }) {
  const [file, setFile] = useState(null);
  const [rights, setRights] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  async function upload(e) {
    e.preventDefault();
    if (!file) return;
    setMsg(null);
    setBusy(true);
    try {
      const form = new FormData();
      form.set('firmSlug', firm.slug);
      form.set('file', file);
      form.set('confirm', rights ? 'true' : 'false');
      await firmApi('/api/firm/logo', { method: 'POST', form });
      setMsg({ tone: 'ok', text: 'Your logo is live.' });
      setFile(null);
      await reload();
    } catch (err) {
      setMsg({ tone: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form id="f-logo" onSubmit={upload} className={`${cardCls} space-y-4 scroll-mt-24`}>
      <h3 className="font-display text-xl text-brand-950">Logo</h3>
      <div className="flex items-center gap-5">
        {hasOwnLogo(firm) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={firm.logo_url} alt={`${firm.name} logo`} className="w-20 h-20 object-contain border border-brand-100 rounded-lg bg-white" />
        ) : (
          <div className="w-20 h-20 rounded-lg bg-brand-50 border border-brand-100 flex items-center justify-center text-xs text-brand-400">No logo</div>
        )}
        <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setFile(e.target.files?.[0] || null)} className="text-sm" />
      </div>
      <p className="text-xs text-brand-500">PNG, JPG or WebP, up to 1 MB. A square image works best.</p>
      <label className="flex items-start gap-3 text-sm text-brand-800">
        <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} className="mt-1" />
        <span>I have the right to use this logo for {firm.name}.</span>
      </label>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <button type="submit" disabled={busy || !file || !rights} className={btnCls}>{busy ? 'Uploading...' : 'Upload logo'}</button>
    </form>
  );
}
