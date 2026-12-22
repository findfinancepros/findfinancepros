import { Suspense } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FirmDashboard from '@/components/firm/FirmDashboard';
import { claimsEnabled } from '@/lib/claims/config';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Firm dashboard',
  robots: { index: false, follow: false },
};

export default function DashboardPage() {
  return (
    <>
      <Navbar />
      <section className="py-10 md:py-14 bg-brand-50/40 min-h-[60vh]">
        <div className="max-w-5xl mx-auto px-6">
          <h1 className="font-display text-3xl md:text-4xl text-brand-950 mb-6">Firm dashboard</h1>
          {claimsEnabled() ? (
            <Suspense fallback={<p className="text-brand-500 text-sm">Loading...</p>}>
              <FirmDashboard />
            </Suspense>
          ) : (
            <p className="text-brand-700">Firm sign-in opens soon.</p>
          )}
        </div>
      </section>
      <Footer />
    </>
  );
}
