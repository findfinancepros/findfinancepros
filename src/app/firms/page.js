import FirmsView, { firmsMetadata } from './view';

export const revalidate = 3600;

export const metadata = firmsMetadata(1);

export default async function FirmsPage() {
  return <FirmsView page={1} />;
}
