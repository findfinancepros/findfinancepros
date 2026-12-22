'use client';

import { CONSENT_EVENT } from '@/lib/legal';

/** Reopens the cookie banner so a visitor can change their choice. */
export default function CookieSettingsButton({ className, children = 'cookie settings' }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(CONSENT_EVENT))}
      className={className || 'text-brand-600 hover:text-brand-700 underline'}
    >
      {children}
    </button>
  );
}
