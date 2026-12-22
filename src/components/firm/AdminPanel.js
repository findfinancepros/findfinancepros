'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import EmailCodeSignIn from './EmailCodeSignIn';
import { useFirmSession, signOut } from './useFirmSession';
import { firmApi } from '@/lib/supabaseBrowser';
import { btnCls, btnQuietCls, btnDangerCls, cardCls, inputCls, Notice, fmtDate } from './ui';

export default function AdminPanel() {
  const session = useFirmSession();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [notes, setNotes] = useState({});
  const [flash, setFlash] = useState(null);

  const load = useCallback(async () => {
    setError('');
    try {
      setData(await firmApi('/api/admin'));
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    if (session) load();
  }, [session, load]);

  async function act(action, id, label) {
    if (action === 'remove_owner' && !window.confirm('Remove this owner? They lose access to the listing.')) return;
    setBusyId(id);
    setFlash(null);
    try {
      await firmApi('/api/admin', { method: 'POST', body: { action, id, note: notes[id] || '' } });
      setFlash({ tone: 'ok', text: `${label}: done.` });
      await load();
    } catch (err) {
      setFlash({ tone: 'error', text: err.message });
    } finally {
      setBusyId('');
    }
  }

  if (session === undefined) return <p className="text-brand-500 text-sm">Loading...</p>;
  if (!session) {
    return (
      <div className={`${cardCls} max-w-xl`}>
        <h2 className="font-display text-2xl text-brand-950 mb-2">Admin sign-in</h2>
        <EmailCodeSignIn />
      </div>
    );
  }
  if (error) {
    return (
      <div className="space-y-4">
        <Notice tone="error">{error}</Notice>
        <button type="button" onClick={signOut} className={btnQuietCls}>Sign out</button>
      </div>
    );
  }
  if (!data) return <p className="text-brand-500 text-sm">Loading...</p>;

  const noteBox = (id) => (
    <input
      placeholder="Note to the firm (optional)"
      value={notes[id] || ''}
      onChange={(e) => setNotes({ ...notes, [id]: e.target.value })}
      className={`${inputCls} sm:max-w-xs`}
    />
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <p className="text-sm text-brand-600">Signed in as <strong>{session.user.email}</strong></p>
        <div className="flex gap-3">
          <button type="button" onClick={load} className={btnQuietCls}>Refresh</button>
          <button type="button" onClick={signOut} className={btnQuietCls}>Sign out</button>
        </div>
      </div>
      {flash && <Notice tone={flash.tone}>{flash.text}</Notice>}

      <section className={cardCls}>
        <h2 className="font-display text-2xl text-brand-950 mb-4">Claims to review ({data.pendingClaims.length})</h2>
        {data.pendingClaims.length === 0 && <p className="text-sm text-brand-600">Nothing waiting.</p>}
        <div className="space-y-4">
          {data.pendingClaims.map((c) => (
            <div key={c.id} className="border border-brand-100 rounded-lg p-4 text-sm space-y-2">
              <div className="flex flex-wrap justify-between gap-2">
                <p className="font-medium text-brand-950">
                  <Link href={`/professional/${c.firm?.slug}`} target="_blank" className="underline">{c.firm?.name}</Link>{' '}
                  <span className="text-brand-500">({c.firm?.city_label}, {c.firm?.province})</span>
                  {c.kind === 'dispute' && <span className="ml-2 text-xs bg-red-50 text-red-700 px-2 py-0.5 rounded-full">Dispute</span>}
                </p>
                <p className="text-brand-500">{fmtDate(c.created_at)}</p>
              </div>
              <p className="text-brand-800">
                {c.claimant_name} · {c.claimant_role} · <strong>{c.email}</strong>
              </p>
              <p className="text-brand-700">Website: {c.website_domain || 'none'} · Listed email: {c.firm?.email || 'none'}{c.matches_listed_email ? ' (same as the claimant)' : ''}</p>
              {c.current_owner && <p className="text-red-700">Currently managed by {c.current_owner}. Approving moves the listing to this claimant.</p>}
              {c.reason && <p className="text-brand-600">{c.reason}</p>}
              {c.message && <p className="text-brand-800 whitespace-pre-wrap">Message: {c.message}</p>}
              <div className="flex flex-wrap gap-3 items-center pt-1">
                {noteBox(c.id)}
                <button type="button" disabled={busyId === c.id} onClick={() => act('approve_claim', c.id, 'Claim approved')} className={btnCls}>Approve</button>
                <button type="button" disabled={busyId === c.id} onClick={() => act('reject_claim', c.id, 'Claim rejected')} className={btnDangerCls}>Reject</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={cardCls}>
        <h2 className="font-display text-2xl text-brand-950 mb-4">Name and city changes ({data.changes.length})</h2>
        {data.changes.length === 0 && <p className="text-sm text-brand-600">Nothing waiting.</p>}
        <div className="space-y-4">
          {data.changes.map((r) => (
            <div key={r.id} className="border border-brand-100 rounded-lg p-4 text-sm space-y-2">
              <p className="font-medium text-brand-950">
                <Link href={`/professional/${r.firm?.slug}`} target="_blank" className="underline">{r.firm?.name}</Link>{' '}
                <span className="text-brand-500">· {fmtDate(r.created_at)} · {r.email}</span>
              </p>
              <p className="text-brand-800">
                {r.field === 'name' ? 'Name' : 'City'}: {r.old_label || 'not set'} <span className="text-brand-500">to</span> <strong>{r.new_label}</strong>
              </p>
              <div className="flex flex-wrap gap-3 items-center pt-1">
                {noteBox(r.id)}
                <button type="button" disabled={busyId === r.id} onClick={() => act('approve_change', r.id, 'Change approved')} className={btnCls}>Approve</button>
                <button type="button" disabled={busyId === r.id} onClick={() => act('reject_change', r.id, 'Change rejected')} className={btnDangerCls}>Reject</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={cardCls}>
        <h2 className="font-display text-2xl text-brand-950 mb-4">Claimed listings ({data.owners.length})</h2>
        {data.owners.length === 0 && <p className="text-sm text-brand-600">None yet.</p>}
        <ul className="divide-y divide-brand-100 text-sm">
          {data.owners.map((o) => (
            <li key={o.firm_id} className="py-2 flex flex-wrap justify-between items-center gap-3">
              <span>
                <Link href={`/professional/${o.firm?.slug}`} target="_blank" className="underline">{o.firm?.name}</Link>{' '}
                <span className="text-brand-500">· {o.email} · since {fmtDate(o.created_at)}</span>
              </span>
              <button type="button" disabled={busyId === o.firm_id} onClick={() => act('remove_owner', o.firm_id, 'Owner removed')} className={btnDangerCls}>
                Remove owner
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className={cardCls}>
        <h2 className="font-display text-2xl text-brand-950 mb-4">Edit log</h2>
        {data.log.length === 0 && <p className="text-sm text-brand-600">No changes yet.</p>}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-brand-500 border-b border-brand-100">
                <th className="py-2 pr-4">When</th>
                <th className="py-2 pr-4">Listing</th>
                <th className="py-2 pr-4">Who</th>
                <th className="py-2 pr-4">What</th>
                <th className="py-2">Details</th>
              </tr>
            </thead>
            <tbody>
              {data.log.map((e) => (
                <tr key={e.id} className="border-b border-brand-50 align-top">
                  <td className="py-2 pr-4 whitespace-nowrap">{fmtDate(e.created_at)}</td>
                  <td className="py-2 pr-4">{e.firm_slug}</td>
                  <td className="py-2 pr-4">{e.actor_email || e.actor_role} <span className="text-brand-400">({e.actor_role})</span></td>
                  <td className="py-2 pr-4">{e.action.replace(/_/g, ' ')}</td>
                  <td className="py-2 font-mono text-xs break-all max-w-md">{JSON.stringify(e.changes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {data.recentClaims.length > 0 && (
        <section className={cardCls}>
          <h2 className="font-display text-2xl text-brand-950 mb-4">Recent decisions</h2>
          <ul className="text-sm space-y-1 text-brand-700">
            {data.recentClaims.map((c) => (
              <li key={c.id}>
                {fmtDate(c.reviewed_at || c.created_at)}: {c.firm?.name}, {c.email}, {c.status}
                {c.method === 'domain_match' ? ' (domain match)' : ''} by {c.reviewed_by || 'system'}
                {c.review_note ? `: ${c.review_note}` : ''}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
