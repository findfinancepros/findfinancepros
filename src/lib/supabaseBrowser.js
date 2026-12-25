'use client';


export function browserSupabase() {
  throw new Error('Sign-in is off in the sample.');
}

/** Call one of our APIs as the signed-in user. */
export async function firmApi(path, { method = 'GET', body, form } = {}) {
  const token = 'sample';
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
