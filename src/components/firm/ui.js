// Small shared pieces for the firm and admin pages.
export const inputCls =
  'w-full border border-brand-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 bg-white scroll-mt-28';
export const labelCls = 'block text-sm font-medium text-brand-800 mb-1';
export const btnCls =
  'inline-flex items-center justify-center bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-medium px-5 py-2.5 rounded-lg transition-colors text-sm';
export const btnQuietCls =
  'inline-flex items-center justify-center bg-brand-50 hover:bg-brand-100 disabled:opacity-60 text-brand-800 font-medium px-4 py-2 rounded-lg transition-colors text-sm border border-brand-100';
export const btnDangerCls =
  'inline-flex items-center justify-center bg-white hover:bg-red-50 disabled:opacity-60 text-red-700 font-medium px-4 py-2 rounded-lg transition-colors text-sm border border-red-200';
export const cardCls = 'bg-white rounded-xl p-6 md:p-8 border border-brand-100';

export function Notice({ tone = 'info', children }) {
  const cls =
    tone === 'error'
      ? 'bg-red-50 border-red-200 text-red-800'
      : tone === 'ok'
        ? 'bg-green-50 border-green-200 text-green-800'
        : 'bg-warm-50 border-warm-100 text-brand-800';
  return <div className={`border rounded-lg px-4 py-3 text-sm leading-relaxed ${cls}`}>{children}</div>;
}

export function fmtDate(value) {
  if (!value) return '';
  try {
    return new Date(value).toLocaleString('en-CA', { dateStyle: 'medium', timeStyle: 'short' });
  } catch {
    return String(value);
  }
}
