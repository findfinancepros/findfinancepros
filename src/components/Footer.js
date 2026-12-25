import Link from 'next/link';
import CookieSettingsButton from '@/components/legal/CookieSettingsButton';
import { claimsEnabled } from '@/lib/claims/config';
import NewsletterSignup from '@/components/NewsletterSignup';

export default function Footer() {
  return (
    <footer className="bg-brand-950 text-white/70 font-body">
      <div className="max-w-6xl mx-auto px-6 pt-12 pb-6">
        <NewsletterSignup />
        <div className="grid grid-cols-2 md:grid-cols-12 gap-8">
          <div className="col-span-2 md:col-span-4">
            <h3 className="font-display text-lg text-white mb-3">
              Find<span className="text-warm-300">Finance</span>Pros
            </h3>
            <p className="text-sm leading-relaxed">
              A directory of accounting, tax, bookkeeping and fractional CFO firms across the United States and Canada.
            </p>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-white font-medium mb-3 text-sm uppercase tracking-wider">Blog</h4>
            <div className="space-y-2 text-sm">
              <Link href="/blog" className="block text-warm-300 hover:text-warm-200 transition-colors">Read Our Blog →</Link>
              <Link href="/submit" className="block text-warm-300 hover:text-warm-200 transition-colors">List Your Firm →</Link>
              {claimsEnabled() && (
                <Link href="/dashboard" className="block hover:text-warm-300 transition-colors">Firm sign-in</Link>
              )}
            </div>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-white font-medium mb-3 text-sm uppercase tracking-wider">Services</h4>
            <div className="space-y-2 text-sm">
              <Link href="/service/tax-advisory" className="block hover:text-warm-300 transition-colors">Tax Accounting</Link>
              <Link href="/service/bookkeeping" className="block hover:text-warm-300 transition-colors">Bookkeeping</Link>
              <Link href="/service/fractional-cfo" className="block hover:text-warm-300 transition-colors">Fractional CFO</Link>
              <Link href="/service/audit-assurance" className="block hover:text-warm-300 transition-colors">Audit</Link>
              <Link href="/services" className="block text-warm-300 hover:text-warm-200 transition-colors">All Services →</Link>
            </div>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-white font-medium mb-3 text-sm uppercase tracking-wider">Industries</h4>
            <div className="space-y-2 text-sm">
              <Link href="/industry/manufacturing" className="block hover:text-warm-300 transition-colors">Manufacturing</Link>
              <Link href="/industry/technology" className="block hover:text-warm-300 transition-colors">Technology</Link>
              <Link href="/industry/healthcare" className="block hover:text-warm-300 transition-colors">Healthcare</Link>
              <Link href="/industries" className="block text-warm-300 hover:text-warm-200 transition-colors">All Industries →</Link>
            </div>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-white font-medium mb-3 text-sm uppercase tracking-wider">Top Cities</h4>
            <div className="space-y-2 text-sm">
              <Link href="/city/toronto" className="block hover:text-warm-300 transition-colors">Toronto</Link>
              <Link href="/city/new-york" className="block hover:text-warm-300 transition-colors">New York</Link>
              <Link href="/city/vancouver" className="block hover:text-warm-300 transition-colors">Vancouver</Link>
              <Link href="/city/chicago" className="block hover:text-warm-300 transition-colors">Chicago</Link>
              <Link href="/cities" className="block text-warm-300 hover:text-warm-200 transition-colors">All Cities →</Link>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 mt-10 pt-4 text-xs text-center space-y-3">
          <nav aria-label="About and legal" className="flex flex-wrap justify-center gap-x-5 gap-y-2">
            <Link href="/about" className="hover:text-warm-300 transition-colors">About</Link>
            <Link href="/contact" className="hover:text-warm-300 transition-colors">Contact</Link>
            <Link href="/privacy" className="hover:text-warm-300 transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-warm-300 transition-colors">Terms of Use</Link>
            <Link href="/disclaimer" className="hover:text-warm-300 transition-colors">Disclaimer</Link>
            <Link href="/corrections" className="hover:text-warm-300 transition-colors">Corrections and Removals</Link>
            <CookieSettingsButton className="hover:text-warm-300 transition-colors">Cookie Settings</CookieSettingsButton>
          </nav>
          <p className="max-w-3xl mx-auto text-white/50 leading-relaxed">
            FindFinancePros is a directory. Listings come from public sources and from the firms themselves. We do not
            verify or endorse any firm and are not responsible for what firms say on our site or their own websites.
          </p>
          <p>© {new Date().getFullYear()} FindFinancePros. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
