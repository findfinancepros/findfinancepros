'use client';

import { useEffect, useState } from 'react';
import { browserSupabase } from '@/lib/supabaseBrowser';

/** Current sign-in: undefined while loading, null when signed out. */
export function useFirmSession() {
  const [session, setSession] = useState(undefined);
  useEffect(() => {
    const sb = browserSupabase();
    sb.auth.getSession().then(({ data }) => setSession(data.session || null));
    const { data: sub } = sb.auth.onAuthStateChange((_event, s) => setSession(s || null));
    return () => sub.subscription.unsubscribe();
  }, []);
  return session;
}

export async function signOut() {
  await browserSupabase().auth.signOut();
}
