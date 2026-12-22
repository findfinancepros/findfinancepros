import { notFound, permanentRedirect } from 'next/navigation';
import { parsePageParam } from '@/components/FirmListing';
import IndustryView, { industryMetadata } from '../../view';

export const revalidate = 3600;

// Rendered on first request, then cached like the other listing pages.
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata(props) {
  const params = await props.params;
  const page = parsePageParam(params.page);
  if (!page) return {};
  return industryMetadata(params.slug, page);
}

export default async function IndustryPagedPage(props) {
  const params = await props.params;
  if (params.page === '1') permanentRedirect(`/industry/${params.slug}`);
  const page = parsePageParam(params.page);
  if (!page) notFound();
  return <IndustryView slug={params.slug} page={page} />;
}
