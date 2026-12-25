import Link from 'next/link';

// The hand-written parts of a city page (src/content/cities/*.json): what
// firms do, prices we read on the firms' own sites, local dates and how to
// check a licence. A firm that is no longer listed drops out by itself.

const card = 'bg-white rounded-xl border border-brand-100';

function Html({ html }) {
  return <div className="prose-article prose-guide font-body text-brand-900" dangerouslySetInnerHTML={{ __html: html }} />;
}

function Section({ id, heading, children }) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="font-display text-2xl text-brand-950 mb-4">{heading}</h2>
      {children}
    </section>
  );
}

/** Text above the firm list: introduction, jump links and firms by need. */
export function CityGuideTop({ guide, city, pros }) {
  const byName = new Map(pros.map((p) => [p.slug, p.name]));
  const groups = (guide.needs?.groups || [])
    .map((g) => ({ need: g.need, firms: g.firms.filter((s) => byName.has(s)) }))
    .filter((g) => g.firms.length);
  const jumps = [
    ['#firms', `All ${pros.length} firms`],
    guide.prices?.rows?.length && ['#prices', 'Prices'],
    guide.dates?.rows?.length && ['#dates', '2027 dates'],
    guide.licence?.html && ['#licence', city.country === 'Canada' ? 'Check a licence' : 'Check a license'],
    guide.faqs?.length && ['#questions', 'Questions'],
  ].filter(Boolean);

  return (
    <div className="pt-10 md:pt-12">
      <div className="max-w-6xl mx-auto px-6">
        <div className="max-w-3xl">
          <Html html={guide.intro.replaceAll('{count}', String(pros.length))} />
          <nav aria-label="On this page" className="flex flex-wrap gap-2 mb-8">
            {jumps.map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="text-sm bg-white text-brand-700 px-4 py-2 rounded-full border border-brand-200 hover:border-brand-400 transition-colors"
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
        {groups.length > 0 && (
          <Section id="needs" heading="Start with what you need">
            <p className="text-brand-700 font-body mb-5 max-w-3xl">{guide.needs.note}</p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {groups.map((g) => (
                <div key={g.need} className={`${card} p-5`}>
                  <h3 className="font-medium text-brand-950 mb-2">{g.need}</h3>
                  <ul className="space-y-1 text-sm">
                    {g.firms.map((slug) => (
                      <li key={slug}>
                        <Link href={`/professional/${slug}`} className="text-brand-600 hover:text-brand-800 underline underline-offset-2">
                          {byName.get(slug)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Section>
        )}
      </div>
    </div>
  );
}

function Table({ head, rows }) {
  return (
    <div className={`${card} overflow-x-auto mb-4`}>
      <table className="w-full text-left text-sm font-body text-brand-900">
        <thead className="bg-brand-50 text-brand-700">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-4 py-3 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-brand-100">
              {r.map((c, j) => (
                <td key={j} className="px-4 py-3 align-top">{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Text below the firm list. `nearby` is [{ slug, label, count }]. */
export function CityGuideBottom({ guide, city, pros, nearby }) {
  const byName = new Map(pros.map((p) => [p.slug, p.name]));
  const prices = (guide.prices?.rows || []).filter((r) => byName.has(r.firm));

  return (
    <div className="py-12 md:py-16 bg-warm-50/40 border-t border-warm-100">
      <div className="max-w-3xl mx-auto px-6 space-y-12">
        {guide.prices && (prices.length > 0 || guide.prices.intro) && (
          <Section id="prices" heading={`What ${city.label} firms charge`}>
            <Html html={guide.prices.intro || ''} />
            {prices.length > 0 && (
              <Table
                head={['Firm', 'Service', 'Published price']}
                rows={prices.map((r) => [
                  <a key="f" href={r.url} target="_blank" rel="noopener noreferrer" className="text-brand-600 hover:text-brand-800 underline underline-offset-2">
                    {byName.get(r.firm)}
                  </a>,
                  r.service,
                  r.price,
                ])}
              />
            )}
            {guide.prices.outro && <Html html={guide.prices.outro} />}
          </Section>
        )}

        {guide.dates?.rows?.length > 0 && (
          <Section id="dates" heading={guide.dates.heading}>
            <Table head={['What', 'Due']} rows={guide.dates.rows} />
            {guide.dates.note && <Html html={guide.dates.note} />}
          </Section>
        )}

        {guide.local?.html && (
          <Section id="local" heading={guide.local.heading}>
            <Html html={guide.local.html} />
          </Section>
        )}

        {guide.licence?.html && (
          <Section id="licence" heading={guide.licence.heading}>
            <Html html={guide.licence.html} />
          </Section>
        )}

        {guide.faqs?.length > 0 && (
          <Section id="questions" heading="Common questions">
            <div className="space-y-5">
              {guide.faqs.map((f) => (
                <div key={f.q}>
                  <h3 className="font-medium text-brand-950 mb-1">{f.q}</h3>
                  <Html html={/^\s*</.test(f.a) ? f.a : `<p>${f.a}</p>`} />
                </div>
              ))}
            </div>
          </Section>
        )}

        {nearby.length > 0 && (
          <Section id="nearby" heading="Nearby">
            <div className="flex flex-wrap gap-3">
              {nearby.map((c) => (
                <Link
                  key={c.slug}
                  href={`/city/${c.slug}`}
                  className="bg-white rounded-lg px-5 py-3 border border-warm-100 hover:border-warm-300 transition-all text-sm font-medium text-brand-800"
                >
                  {c.label} <span className="text-brand-400 text-xs">{c.count} firms</span>
                </Link>
              ))}
            </div>
          </Section>
        )}

        <p className="text-sm text-brand-600 font-body leading-relaxed border-t border-warm-200 pt-6">
          {guide.disclosure &&
            'FindFinancePros is run by FPnA People Inc., a finance and accounting management consulting firm that has a featured listing on this page. '}
          We don&rsquo;t verify or endorse the firms we list. Prices were read on the firms&rsquo; own websites in December
          2026 and can change. This page is general information, not tax advice. See our{' '}
          <Link href="/disclaimer" className="underline hover:text-brand-800">Disclaimer</Link>.
        </p>
      </div>
    </div>
  );
}
