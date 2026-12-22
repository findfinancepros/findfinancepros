'use client';

import { useState } from 'react';
import { browserSupabase } from '@/lib/supabaseBrowser';
import { inputCls, labelCls, btnCls, btnQuietCls, Notice } from './ui';

// Two steps: enter an email, then the one-time code we email to it.
export default function EmailCodeSignIn({ intro, onSignedIn }) {
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function sendCode(e) {
    e?.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/auth/code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || !out.ok) throw new Error(out.error || 'Could not send a code. Please try again.');
      setStep('code');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function verify(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { data, error: vErr } = await browserSupabase().auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: code.replace(/\s/g, ''),
        type: 'email',
      });
      if (vErr || !data?.session) throw new Error('That code did not work. Check it, or send a new one.');
      onSignedIn?.(data.session);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (step === 'email') {
    return (
      <form onSubmit={sendCode} className="space-y-4">
        {intro && <p className="text-brand-700 text-sm leading-relaxed">{intro}</p>}
        <div>
          <label htmlFor="signin-email" className={labelCls}>Work email</label>
          <input
            id="signin-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputCls}
            placeholder="name@yourfirm.com"
          />
        </div>
        {error && <Notice tone="error">{error}</Notice>}
        <button type="submit" disabled={busy} className={btnCls}>{busy ? 'Sending...' : 'Email me a code'}</button>
        <p className="text-xs text-brand-500">No password needed. We email you a one-time code.</p>
      </form>
    );
  }

  return (
    <form onSubmit={verify} className="space-y-4">
      <p className="text-brand-700 text-sm leading-relaxed">
        We sent a sign-in code to <strong>{email}</strong>. It can take a minute to arrive. Check your spam folder if
        you do not see it.
      </p>
      <div>
        <label htmlFor="signin-code" className={labelCls}>Code</label>
        <input
          id="signin-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          maxLength={10}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className={`${inputCls} tracking-widest text-lg`}
          placeholder="Code from the email"
        />
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className={btnCls}>{busy ? 'Checking...' : 'Sign in'}</button>
        <button type="button" disabled={busy} onClick={sendCode} className={btnQuietCls}>Send a new code</button>
        <button type="button" disabled={busy} onClick={() => { setStep('email'); setCode(''); setError(''); }} className={btnQuietCls}>
          Use another email
        </button>
      </div>
    </form>
  );
}
