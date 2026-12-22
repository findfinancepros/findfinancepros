import { serializeJsonLd } from '@/lib/structuredData';

/** Renders one JSON-LD block. Skips null/undefined data. */
export default function JsonLd({ data }) {
  if (!data) return null;
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
