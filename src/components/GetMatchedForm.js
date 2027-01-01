'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { trackFormStart, trackFormSubmission } from '@/lib/analytics';

export default function GetMatchedForm({ services, cities }) {
  const searchParams = useSearchParams();
  const firmSlug = searchParams.get('firm') || '';

  const [audience, setAudience] = useState(''); // client | firm
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [city, setCity] = useState('');
  const [message, setMessage] = useState('');
  const [selectedServices, setSelectedServices] = useState([]);
  const [status, setStatus] = useState('idle'); // idle | submitting | success | error
  const [errorMsg, setErrorMsg] = useState('');
  const [website, setWebsite] = useState(''); // honeypot: hidden from people, bots fill it
  const [matched, setMatched] = useState(0);
  const loadedAtRef = useRef(0);
  useEffect(() => {
    loadedAtRef.current = Date.now();
  }, []);

  const formStartedRef = useRef(false);
  function handleFormStart() {
    if (formStartedRef.current) return;
    formStartedRef.current = true;
    trackFormStart('get_matched');
  }

  function toggleService(slug) {
    setSelectedServices((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!email || audience !== 'client') return;
    setStatus('submitting');
    setErrorMsg('');
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audience,
          name,
          email,
          phone,
          company,
          message,
          city,
          servicesNeeded: selectedServices,
          firmSlug,
          website,
          elapsedMs: loadedAtRef.current ? Date.now() - loadedAtRef.current : -1,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Something went wrong. Please try again.');
      }
      trackFormSubmission('get_matched');
      setMatched(typeof data.matched === 'number' ? data.matched : 0);
      setStatus('success');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err?.message || 'Something went wrong. Please try again.');
    }
  }

  if (status === 'success') {
    return (
      <div className="bg-white border border-brand-100 rounded-xl p-8 text-center">
        <h2 className="font-display text-2xl text-brand-950 mb-3">Thanks, we got it.</h2>
        <p className="text-brand-700 font-body leading-relaxed">
          {matched > 0
            ? `We sent your request to ${matched} matching firm${matched === 1 ? '' : 's'}. Check your inbox for their names. They may contact you directly.`
            : 'We\u2019ll review your request and reach out within one business day with finance professionals matched to your needs.'}
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      onFocus={handleFormStart}
      className="bg-white border border-brand-100 rounded-xl p-6 md:p-8 space-y-5"
    >
      <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', top: 'auto', width: 1, height: 1, overflow: 'hidden' }}>
        <label htmlFor="website">Leave this field empty</label>
        <input
          id="website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <fieldset>
        <legend className="block text-sm font-medium text-brand-800 mb-2">
          Which one are you? <span className="text-red-500">*</span>
        </legend>
        <div className="grid sm:grid-cols-2 gap-2">
          {[
            ['client', 'I need an accountant, bookkeeper or CFO'],
            ['firm', 'I run an accounting or finance firm'],
          ].map(([value, label]) => (
            <label
              key={value}
              className={`flex items-center gap-3 px-3 py-3 border rounded-lg cursor-pointer text-sm ${
                audience === value ? 'border-warm-400 bg-warm-50' : 'border-brand-200 hover:border-warm-300'
              }`}
            >
              <input
                type="radio"
                name="audience"
                value={value}
                required
                checked={audience === value}
                onChange={() => setAudience(value)}
                className="text-warm-500 focus:ring-warm-400"
              />
              <span className="text-brand-800">{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {audience === 'firm' ? (
        <div className="bg-brand-50 border border-brand-100 rounded-lg p-5 space-y-4">
          <p className="text-brand-800 font-body leading-relaxed">
            This form is for businesses looking for a firm. To be found by them, list your firm for free. Already
            listed? Open your firm&rsquo;s page and choose &ldquo;Claim this listing&rdquo;.
          </p>
          <Link
            href="/submit"
            className="inline-block bg-brand-600 hover:bg-brand-700 text-white font-medium px-6 py-2.5 rounded-lg transition-colors"
          >
            List your firm
          </Link>
        </div>
      ) : (
      <>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-brand-800 mb-1">Name</label>
          <input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-2.5 border border-brand-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-warm-400 text-brand-900"
          />
        </div>
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-brand-800 mb-1">
            Email <span className="text-red-500">*</span>
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2.5 border border-brand-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-warm-400 text-brand-900"
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-brand-800 mb-1">Phone (optional)</label>
          <input
            id="phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-4 py-2.5 border border-brand-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-warm-400 text-brand-900"
          />
        </div>
        <div>
          <label htmlFor="company" className="block text-sm font-medium text-brand-800 mb-1">Company</label>
          <input
            id="company"
            type="text"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className="w-full px-4 py-2.5 border border-brand-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-warm-400 text-brand-900"
          />
        </div>
      </div>

      <div>
        <label htmlFor="city" className="block text-sm font-medium text-brand-800 mb-1">Your city</label>
        <select
          id="city"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="w-full px-4 py-2.5 border border-brand-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-warm-400 text-brand-900 bg-white"
        >
          <option value="">Select a city...</option>
          {cities.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.label}, {c.province}
            </option>
          ))}
        </select>
      </div>

      <div>
        <span className="block text-sm font-medium text-brand-800 mb-2">Services needed</span>
        <div className="grid sm:grid-cols-2 gap-2">
          {services.map((s) => (
            <label
              key={s.slug}
              className="flex items-center gap-2 px-3 py-2 border border-brand-100 rounded-lg hover:border-warm-300 cursor-pointer text-sm"
            >
              <input
                type="checkbox"
                checked={selectedServices.includes(s.slug)}
                onChange={() => toggleService(s.slug)}
                className="rounded border-brand-300 text-warm-500 focus:ring-warm-400"
              />
              <span className="text-brand-800">{s.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="message" className="block text-sm font-medium text-brand-800 mb-1">
          What do you need help with? (optional)
        </label>
        <textarea
          id="message"
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Stage, revenue, current finance setup, what's prompting the search..."
          className="w-full px-4 py-2.5 border border-brand-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-warm-400 text-brand-900"
        />
      </div>

      {status === 'error' && (
        <p className="text-sm text-red-600">{errorMsg}</p>
      )}

      <p className="text-xs text-brand-600 leading-relaxed">
        By submitting, you agree that FindFinancePros may use your details to respond to your request and may share
        them with the finance professionals we match you with. You also agree to our{' '}
        <Link href="/terms" className="underline hover:text-brand-800">Terms of Use</Link> and{' '}
        <Link href="/privacy" className="underline hover:text-brand-800">Privacy Policy</Link>.
      </p>

      <button
        type="submit"
        disabled={status === 'submitting' || !email}
        className="w-full bg-warm-500 hover:bg-warm-600 disabled:opacity-60 text-white font-medium px-8 py-3 rounded-lg transition-colors"
      >
        {status === 'submitting' ? 'Sending...' : 'Get Matched'}
      </button>

      <p className="text-xs text-brand-500 text-center">
        We&rsquo;ll respond within one business day. No spam.
      </p>
      </>
      )}
    </form>
  );
}
