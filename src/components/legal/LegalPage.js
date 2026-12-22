import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { LEGAL, isPlaceholder } from '@/lib/legal';

/** Renders a value from LEGAL, highlighted while it is still a placeholder. */
export function V({ k }) {
  const value = LEGAL[k];
  if (isPlaceholder(value)) {
    return <mark className="bg-yellow-200 text-brand-950 px-1 rounded">{value}</mark>;
  }
  return <>{value}</>;
}

/** An email value from LEGAL as a mailto link, or the highlighted placeholder. */
export function Email({ k }) {
  const value = LEGAL[k];
  if (isPlaceholder(value)) return <V k={k} />;
  return (
    <a href={`mailto:${value}`} className="text-brand-600 hover:text-brand-700 underline">
      {value}
    </a>
  );
}

export function H2({ id, children }) {
  return (
    <h2 id={id} className="font-display text-2xl text-brand-950 mt-10 mb-3 scroll-mt-24">
      {children}
    </h2>
  );
}

export function H3({ children }) {
  return <h3 className="font-display text-lg text-brand-950 mt-6 mb-2">{children}</h3>;
}

export function P({ children }) {
  return <p className="text-brand-800 font-body leading-relaxed mb-4">{children}</p>;
}

export function UL({ children }) {
  return (
    <ul className="list-disc pl-6 space-y-2 text-brand-800 font-body leading-relaxed mb-4">
      {children}
    </ul>
  );
}

export function A({ href, children }) {
  const cls = 'text-brand-600 hover:text-brand-700 underline';
  if (href.startsWith('/')) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className={cls} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export default function LegalPage({ title, crumb, intro, children }) {
  return (
    <>
      <Navbar />

      <section className="hero-gradient text-white py-14 md:py-20">
        <div className="max-w-3xl mx-auto px-6">
          <p className="text-warm-300 font-body text-sm uppercase tracking-wider mb-2">
            <Link href="/" className="hover:text-white transition-colors">Home</Link> / {crumb}
          </p>
          <h1 className="font-display text-3xl md:text-5xl mb-3">{title}</h1>
          {intro && <p className="text-white/80 font-body text-lg">{intro}</p>}
        </div>
      </section>

      <section className="py-12 md:py-16">
        <div className="max-w-3xl mx-auto px-6">
          <div className="bg-white border border-brand-100 rounded-xl p-6 md:p-10">
            <p className="text-sm text-brand-500 font-body mb-6">
              Effective date: <V k="effectiveDate" />
              <br />
              Last updated: <V k="lastUpdated" />
            </p>
            {children}
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}
