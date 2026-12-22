import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { LEGAL } from '@/lib/legal';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Stop client requests',
  robots: { index: false, follow: false },
};

export default async function StopLeadsPage(props) {
  const sp = (await props.searchParams) || {};
  const f = typeof sp.f === 'string' ? sp.f : '';
  const t = typeof sp.t === 'string' ? sp.t : '';
  const test = sp.test === '1';

  let body;
  if (sp.done === '1') {
    body = (
      <p className="text-brand-700 leading-relaxed">
        {test
          ? 'This was a test email, so nothing changed.'
          : 'Done. Your firm will not receive client requests from FindFinancePros. Your listing stays on the site.'}{' '}
        To turn requests back on, email{' '}
        <a href={`mailto:${LEGAL.listingsEmail}`} className="underline">{LEGAL.listingsEmail}</a>.
      </p>
    );
  } else if (sp.error === '1' || !f || !t) {
    body = (
      <p className="text-brand-700 leading-relaxed">
        This link is not valid. Email{' '}
        <a href={`mailto:${LEGAL.listingsEmail}`} className="underline">{LEGAL.listingsEmail}</a> and we will stop
        sending requests to your firm.
      </p>
    );
  } else {
    body = (
      <form action="/api/leads/stop" method="post" className="space-y-4">
        <p className="text-brand-700 leading-relaxed">
          Press the button to stop FindFinancePros from sending client requests to your firm. Your listing stays on the
          site.
        </p>
        <input type="hidden" name="f" value={f} />
        <input type="hidden" name="t" value={t} />
        <input type="hidden" name="confirm" value="1" />
        {test && <input type="hidden" name="test" value="1" />}
        <button type="submit" className="bg-warm-500 hover:bg-warm-600 text-white font-medium px-6 py-2.5 rounded-lg">
          Stop client requests
        </button>
      </form>
    );
  }

  return (
    <>
      <Navbar />
      <section className="py-16">
        <div className="max-w-xl mx-auto px-6">
          <h1 className="font-display text-3xl text-brand-950 mb-4">Stop client requests</h1>
          {body}
        </div>
      </section>
      <Footer />
    </>
  );
}
