'use client';

import { useState } from 'react';
import Link from 'next/link';
import EmailCodeSignIn from './EmailCodeSignIn';
import { useFirmSession, signOut } from './useFirmSession';
import { firmApi } from '@/lib/supabaseBrowser';
import { inputCls, labelCls, btnCls, btnQuietCls, cardCls, Notice } from './ui';

export default function ClaimFlow({ firm }) {
  const session = useFirmSession();
  const [form, setForm] = useState({ claimantName: '', claimantRole: '', message: '', confirm: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const domainHint = firm.websiteDomain
    ? `If your email address is on ${firm.websiteDomain}, your claim is approved right away. Any other address, such as Gmail, comes to our team to check first.`
    : 'This listing has no website on file, so our team checks each claim by hand.';

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const out = await firmApi('/api/claims', { method: 'POST', body: { firmSlug: firm.slug, ...form } });
      setResult(out);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (session === undefined) return <div className={cardCls}><p className="text-brand-500 text-sm">Loading...</p></div>;

  if (result) {
    return (
      <div className={cardCls}>
        {result.status === 'approved' ? (
          <>
            <h2 className="font-display text-2xl text-brand-950 mb-3">You now manage {firm.name}</h2>
            <p className="text-brand-700 mb-5">You can update your listing and see the client requests sent to you.</p>
            <Link href={`/dashboard?firm=${firm.slug}`} className={btnCls}>Go to your dashboard</Link>
          </>
        ) : (
          <>
            <h2 className="font-display text-2xl text-brand-950 mb-3">Thanks, we received your claim</h2>
            <p className="text-brand-700 leading-relaxed">
              {result.kind === 'dispute'
                ? 'This listing is already managed by someone else, so our team will look into it and email you.'
                : 'Our team checks claims like this by hand and will email you when it is approved, usually within a few business days.'}
            </p>
          </>
        )}
      </div>
    );
  }

  if (!session) {
    return (
      <div className={cardCls}>
        <h2 className="font-display text-2xl text-brand-950 mb-2">Claim {firm.name}</h2>
        <p className="text-brand-700 text-sm leading-relaxed mb-5">
          Claiming is free. Once it is yours, you can update your description, services and contact details, add a logo,
          and see every client request sent to you. {domainHint}
        </p>
        <EmailCodeSignIn intro="First, confirm your email address." />
      </div>
    );
  }

  return (
    <form onSubmit={submit} className={`${cardCls} space-y-4`}>
      <h2 className="font-display text-2xl text-brand-950">Claim {firm.name}</h2>
      <p className="text-brand-700 text-sm leading-relaxed">
        Signed in as <strong>{session.user.email}</strong>.{' '}
        <button type="button" onClick={signOut} className="underline hover:text-brand-900">Use another email</button>
      </p>
      <Notice>{domainHint}</Notice>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="claim-name" className={labelCls}>Your name</label>
          <input
            id="claim-name"
            required
            value={form.claimantName}
            onChange={(e) => setForm({ ...form, claimantName: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label htmlFor="claim-role" className={labelCls}>Your role at the firm</label>
          <input
            id="claim-role"
            required
            value={form.claimantRole}
            onChange={(e) => setForm({ ...form, claimantRole: e.target.value })}
            className={inputCls}
            placeholder="Owner, partner, office manager"
          />
        </div>
      </div>
      <div>
        <label htmlFor="claim-msg" className={labelCls}>Anything we should know (optional)</label>
        <textarea
          id="claim-msg"
          rows={3}
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          className={inputCls}
          placeholder="For example, a link to a page on your website that names you"
        />
      </div>
      <label className="flex items-start gap-3 text-sm text-brand-800">
        <input
          type="checkbox"
          required
          checked={form.confirm}
          onChange={(e) => setForm({ ...form, confirm: e.target.checked })}
          className="mt-1"
        />
        <span>
          I am authorized to act for {firm.name}, and the details I add to this listing will be accurate. I agree to the{' '}
          <Link href="/terms#firm-listings" className="underline">Terms of Use</Link>.
        </span>
      </label>
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy || !form.confirm} className={btnCls}>{busy ? 'Sending...' : 'Claim this listing'}</button>
        <Link href={`/professional/${firm.slug}`} className={btnQuietCls}>Back to the listing</Link>
      </div>
    </form>
  );
}
