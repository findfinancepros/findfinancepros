import { getAllServices } from '@/lib/data';
import ServiceView, { serviceMetadata } from './view';

export const revalidate = 3600;

export async function generateStaticParams() {
  const services = await getAllServices();
  return services.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata(props) {
  const params = await props.params;
  return serviceMetadata(params.slug, 1);
}

export default async function ServicePage(props) {
  const params = await props.params;
  return <ServiceView slug={params.slug} page={1} />;
}
