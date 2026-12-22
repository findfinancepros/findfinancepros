import { notFound, permanentRedirect } from 'next/navigation';
import { parsePageParam } from '@/components/FirmListing';
import FirmsView, { firmsMetadata } from '../../view';

export const revalidate = 3600;

// Rendered on first request, then cached like the other listing pages.
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata(props) {
  const params = await props.params;
  const page = parsePageParam(params.page);
  return page ? firmsMetadata(page) : {};
}

export default async function FirmsPagedPage(props) {
  const params = await props.params;
  if (params.page === '1') permanentRedirect('/firms');
  const page = parsePageParam(params.page);
  if (!page) notFound();
  return <FirmsView page={page} />;
}
