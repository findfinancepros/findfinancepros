// /llms.txt: a plain-text guide to the directory for AI tools (see
// https://llmstxt.org). It says what the site is, how listings are sourced,
// and links the pages most worth reading, with counts taken from the
// database at build or revalidate time. Only pages we let Google index are
// linked, so AI tools are pointed at the same substantive pages.
import {
  getFirmFacets,
  getAllCities,
  getAllServices,
  getAllIndustries,
} from '@/lib/data';
import { buildLlmsTxt } from '@/lib/llmsTxt';

export const revalidate = 3600;

export async function GET() {
  const [facets, cities, services, industries] = await Promise.all([
    getFirmFacets(),
    getAllCities(),
    getAllServices(),
    getAllIndustries(),
  ]);
  const body = buildLlmsTxt({ facets, cities, services, industries });
  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
