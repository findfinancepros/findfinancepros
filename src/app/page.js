import Link from 'next/link';

export default function Sample() {
  return (
    <main className="max-w-2xl mx-auto px-6 py-16 space-y-4 text-brand-900">
      <h1 className="font-display text-3xl">Sample: a claimed firm edits its page</h1>
      <ol className="list-decimal pl-5 space-y-2">
        <li><Link className="underline" href="/dashboard">Open the dashboard</Link> as the invented firm, change the text and save.</li>
        <li><Link className="underline" href="/professional/sample-accounting">Open its public page</Link> to see the change.</li>
      </ol>
      <p className="text-sm text-brand-600">Nothing here touches the real directory. Your edits stay in this browser.</p>
    </main>
  );
}
