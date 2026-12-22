'use client';

import { createClient } from '@supabase/supabase-js';

// Browser client for firm sign-in. Keeps the session in this browser only.
let client;
export function browserSupabase() {
  if (!client) {
    client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'ffp-firm-auth' },
    });
  }
  return client;
}

/** Call one of our APIs as the signed-in user. */
export async function firmApi(path, { method = 'GET', body, form } = {}) {
  const { data } = await browserSupabase().auth.getSession();
  const token = data?.session?.access_token;
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(path, {
    method,
    headers,
    body: form || (body !== undefined ? JSON.stringify(body) : undefined),
    cache: 'no-store',
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok || out.ok === false) {
    const err = new Error(out.error || 'Something went wrong. Please try again.');
    err.status = res.status;
    throw err;
  }
  return out;
}
