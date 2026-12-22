// A short data-driven introduction under a category page's header.
export default function PageIntro({ paragraphs }) {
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
        </div>
      </div>
    </section>
  );
}
