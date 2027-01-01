import { createClient } from '@supabase/supabase-js';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { verifyReleaseToken } from '@/lib/leadRouting/guard';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Send a held request',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

const str = (v) => (typeof v === 'string' ? v : '');

async function heldLead(id) {
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data } = await supabase
    .from('leads')
    .select('name, company, city, services_needed, message, routing_note')
    .eq('id', id)
    .eq('routing_status', 'held')
    .maybeSingle();
  return data;
}

export default async function ReleaseLeadPage(props) {
  const sp = (await props.searchParams) || {};
  const l = str(sp.l);
  const t = str(sp.t);
  const r = str(sp.r);
  const n = parseInt(str(sp.n), 10) || 0;
  const text = (s) => <p className="text-brand-700 leading-relaxed">{s}</p>;

  let body;
  if (sp.done === 'routed') body = text(`Sent to ${n} firm${n === 1 ? '' : 's'}. The client got an email naming ${n === 1 ? 'it' : 'them'}.`);
  else if (sp.done === 'no_match') body = text('No listed firm matches this request, so nothing went to firms. The client was told you will follow up.');
  else if (sp.done === 'off') body = text('Lead routing is switched off, so nothing was sent.');
  else if (sp.done === 'already') body = text('This request was already handled, so nothing more was sent.');
  else if (sp.error === '1' || !verifyReleaseToken(l, r, t, process.env.LEAD_ROUTING_SECRET || '')) body = text('This link is not valid, or the request could not be sent. Nothing went out from this page.');
  else {
    const lead = await heldLead(l);
    body = !lead ? (
      text('This request was already handled, so there is nothing to send.')
    ) : (
      <form action="/api/leads/release" method="post" className="space-y-5">
        <dl className="space-y-3 text-brand-800">
          {[
            ['Why it was held', (lead.routing_note || '').replace(/^Held: /, '')],
            ['Name', lead.name],
            ['Company', lead.company],
            ['City', lead.city],
            ['Services', (lead.services_needed || []).join(', ')],
            ['Message', lead.message],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-sm font-medium text-brand-600">{k}</dt>
              <dd className="whitespace-pre-wrap">{v || 'Not given'}</dd>
            </div>
          ))}
        </dl>
        <input type="hidden" name="l" value={l} />
        <input type="hidden" name="t" value={t} />
        <input type="hidden" name="r" value={r} />
        <button type="submit" className="bg-warm-500 hover:bg-warm-600 text-white font-medium px-6 py-2.5 rounded-lg">
          Send to up to 3 firms
        </button>
        <p className="text-sm text-brand-600">If this isn&rsquo;t a real client, close this page. Nothing will be sent.</p>
      </form>
    );
  }

  return (
    <>
      <Navbar />
      <section className="py-16">
        <div className="max-w-xl mx-auto px-6">
          <h1 className="font-display text-3xl text-brand-950 mb-4">Send a held request</h1>
          {body}
        </div>
      </section>
      <Footer />
    </>
  );
}
