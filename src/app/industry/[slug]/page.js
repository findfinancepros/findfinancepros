import { getAllIndustries } from '@/lib/data';
import IndustryView, { industryMetadata } from './view';

export const revalidate = 3600;

export async function generateStaticParams() {
  const industries = await getAllIndustries();
  return industries.map((ind) => ({ slug: ind.slug }));
}

export async function generateMetadata(props) {
  const params = await props.params;
  return industryMetadata(params.slug, 1);
}

export default async function IndustryPage(props) {
  const params = await props.params;
  return <IndustryView slug={params.slug} page={1} />;
}
