import Script from 'next/script';
import './globals.css';
import BackToTop from '@/components/BackToTop';
import CookieConsent from '@/components/legal/CookieConsent';
import JsonLd from '@/components/JsonLd';
import { siteGraph } from '@/lib/structuredData';

const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

export const metadata = {
  metadataBase: new URL('https://www.findfinancepros.com'),
  title: {
    default: 'Find Accounting, Tax and CFO Firms | FindFinancePros',
    template: '%s | FindFinancePros',
  },
  description:
    'Find accounting, tax, advisory and fractional CFO firms across the United States and Canada. Compare firms by city and service, or get matched with the right fit.',
  keywords: [
    'accounting firm',
    'tax advisor',
    'fractional CFO',
    'FP&A consultant',
    'controller',
    'bookkeeper',
    'finance professional',
    'Canada',
    'United States',
  ],
  icons: {
    icon: [
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    title: 'Find Accounting, Tax and CFO Firms | FindFinancePros',
    description:
      'Directory of accounting, tax, advisory and fractional CFO firms across the United States and Canada.',
    url: 'https://www.findfinancepros.com',
    siteName: 'FindFinancePros',
    locale: 'en_US',
    type: 'website',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <JsonLd data={siteGraph()} />
        {false && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                window.gtag = gtag;
                gtag('consent', 'default', {
                  ad_storage: 'denied',
                  ad_user_data: 'denied',
                  ad_personalization: 'denied',
                  analytics_storage: 'denied',
                });
                try {
                  if (localStorage.getItem('ffp-cookie-consent') === 'granted') {
                    gtag('consent', 'update', { analytics_storage: 'granted' });
                  }
                } catch (e) {}
                gtag('js', new Date());
                gtag('config', '${GA_ID}');
              `}
            </Script>
          </>
        )}
        <p className="bg-warm-100 text-brand-900 text-sm text-center px-4 py-2">
          Sample with an invented firm. Nothing here touches the real directory. <a href="/dashboard" className="underline">Dashboard</a> · <a href="/professional/sample-accounting" className="underline">Public page</a> · <a href="/city/toronto" className="underline">City list</a>
        </p>
        {children}
        <BackToTop />
        <CookieConsent />
      </body>
    </html>
  );
}
