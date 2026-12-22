import { notFound, permanentRedirect } from 'next/navigation';
import { parsePageParam } from '@/components/FirmListing';
import ServiceView, { serviceMetadata } from '../../view';

export const revalidate = 3600;

// Rendered on first request, then cached like the other listing pages.
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata(props) {
  const params = await props.params;
  const page = parsePageParam(params.page);
  if (!page) return {};
  return serviceMetadata(params.slug, page);
}

export default async function ServicePagedPage(props) {
  const params = await props.params;
  if (params.page === '1') permanentRedirect(`/service/${params.slug}`);
  const page = parsePageParam(params.page);
  if (!page) notFound();
  return <ServiceView slug={params.slug} page={page} />;
}
