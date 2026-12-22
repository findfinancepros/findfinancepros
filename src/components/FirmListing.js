import ProfessionalCard from './ProfessionalCard';
import Pagination from './Pagination';

// Server-rendered, paginated firm list for the long listings (services,
// industries, all firms). Each page is its own URL (/service/x/page/2) with
// plain links to every firm on it, so Google can reach every profile by
// following links. The old client-side grid received every firm in the
// listing (up to ~1,900) and only ever rendered the first 12 as links.
export default function FirmListing({ pros, total, page, pageSize, basePath }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize;

  return (
    <div>
      <p className="text-sm text-brand-600 font-body mb-6">
        Showing {total === 0 ? 0 : start + 1}-{Math.min(start + pros.length, total)} of{' '}
        {total.toLocaleString('en-US')}
        {totalPages > 1 ? ` · Page ${page} of ${totalPages}` : ''}
      </p>
      <div className="grid md:grid-cols-2 gap-6">
        {pros.map((pro) => (
          <ProfessionalCard key={pro.slug} pro={pro} />
        ))}
      </div>
      <Pagination currentPage={page} totalPages={totalPages} basePath={basePath} pathStyle />
    </div>
  );
}

/** JSON-LD ItemList entries for one page of a listing, with profile URLs. */
export function itemListElements(pros, startPosition = 1, areaServed) {
  return pros.map((p, i) => ({
    '@type': 'ListItem',
    position: startPosition + i,
    url: `https://www.findfinancepros.com/professional/${p.slug}`,
    item: {
      '@type': 'ProfessionalService',
      name: p.name,
      description: p.description,
      ...(areaServed ? { areaServed } : {}),
    },
  }));
}

/** Parse a /page/[page] segment. Returns an integer >= 2, or null. */
export function parsePageParam(value) {
  if (!/^\d+$/.test(String(value || ''))) return null;
  const n = parseInt(value, 10);
  return n >= 2 && n <= 10000 ? n : null;
}
