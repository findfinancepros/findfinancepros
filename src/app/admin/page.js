import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AdminPanel from '@/components/firm/AdminPanel';
import { claimsEnabled } from '@/lib/claims/config';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Admin',
  robots: { index: false, follow: false },
};

// Access is checked by the API (ADMIN_EMAILS). This page holds no data itself.
export default function AdminPage() {
  return (
    <>
      <Navbar />
      <section className="py-10 md:py-14 bg-brand-50/40 min-h-[60vh]">
        <div className="max-w-6xl mx-auto px-6">
          <h1 className="font-display text-3xl md:text-4xl text-brand-950 mb-6">Listing claims and changes</h1>
          {claimsEnabled() ? <AdminPanel /> : <p className="text-brand-700">Firm claims are switched off.</p>}
        </div>
      </section>
      <Footer />
    </>
  );
}
