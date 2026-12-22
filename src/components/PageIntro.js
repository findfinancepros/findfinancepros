// A short data-driven introduction under a category page's header.
// `updated` (a Date) adds when the listing data on the page last changed, so
// readers and AI search tools can tell how fresh the counts are.
export default function PageIntro({ paragraphs, updated }) {
  if (!paragraphs || paragraphs.length === 0) return null;
  return (
    <section className="pt-10 md:pt-12">
      <div className="max-w-6xl mx-auto px-6">
        <div className="max-w-3xl space-y-3">
          {paragraphs.map((p, i) => (
            <p key={i} className="text-brand-800 font-body leading-relaxed">
              {p}
            </p>
          ))}
          {updated && (
            <p className="text-brand-500 font-body text-sm">
              Listing data last updated{' '}
              <time dateTime={updated.toISOString().slice(0, 10)}>
                {updated.toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  timeZone: 'UTC',
                })}
              </time>
              .
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
