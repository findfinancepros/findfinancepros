'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CONSENT_KEY, CONSENT_EVENT } from '@/lib/legal';

function readChoice() {
  try {
    return window.localStorage.getItem(CONSENT_KEY);
  } catch {
    return null;
  }
}

function applyChoice(choice) {
  if (typeof window.gtag !== 'function') return;
  window.gtag('consent', 'update', {
    analytics_storage: choice === 'granted' ? 'granted' : 'denied',
  });
}

/**
 * Cookie banner. Google Analytics starts with analytics_storage denied (see
 * layout.js), so it sets no cookies until the visitor clicks Accept. A Global
 * Privacy Control signal counts as Decline and the banner is not shown.
 */
export default function CookieConsent() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const stored = readChoice();
    if (!stored && !navigator.globalPrivacyControl) setOpen(true);
    const reopen = () => setOpen(true);
    window.addEventListener(CONSENT_EVENT, reopen);
    return () => window.removeEventListener(CONSENT_EVENT, reopen);
  }, []);

  function choose(choice) {
    try {
      window.localStorage.setItem(CONSENT_KEY, choice);
    } catch {
      // Private mode or storage blocked: the choice still applies to this page.
    }
    applyChoice(choice);
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookie choice"
      className="fixed inset-x-0 bottom-0 z-50 p-4"
    >
      <div className="max-w-3xl mx-auto bg-brand-950 text-white rounded-xl shadow-xl p-5 md:flex md:items-center md:gap-6">
        <p className="text-sm text-white/80 font-body leading-relaxed mb-4 md:mb-0">
          We use Google Analytics cookies to understand how the site is used. They are off unless you accept. See our{' '}
          <Link href="/privacy#cookies" className="text-warm-300 underline hover:text-warm-200">
            Privacy Policy
          </Link>
          .
        </p>
        <div className="flex gap-3 shrink-0">
          <button
            type="button"
            onClick={() => choose('denied')}
            className="px-4 py-2 rounded-lg border border-white/30 text-sm text-white hover:bg-white/10 transition-colors"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={() => choose('granted')}
            className="px-4 py-2 rounded-lg bg-warm-500 hover:bg-warm-600 text-sm text-white font-medium transition-colors"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
