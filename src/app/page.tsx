import { client } from "@/sanity/client";
import {
  ALL_PRODUCTS_QUERY,
  ALL_SECTIONS_QUERY,
  QUESTIONS_QUERY,
} from "@/sanity/queries";
import type { ProductDocument, Question, SectionDocument } from "@/sanity/types";
import { PersonalizationProvider } from "@/context/PersonalizationContext";
import { DynamicSection } from "@/components/DynamicSection";
import { SiteGuide } from "@/components/SiteGuide";
import { defaultPageContent, withMockFallback } from "@/lib/mock-content";

export default async function Home() {
  const [sections, products, questions] = await Promise.all([
    client.fetch<SectionDocument[]>(ALL_SECTIONS_QUERY).catch(() => []),
    client.fetch<ProductDocument[]>(ALL_PRODUCTS_QUERY).catch(() => []),
    client.fetch<Question[]>(QUESTIONS_QUERY).catch(() => []),
  ]);

  const data = withMockFallback(null, sections ?? [], products ?? [], questions ?? []);
  const initialContent = defaultPageContent(data.sections, data.products);

  return (
    <PersonalizationProvider initialContent={initialContent}>
      <DynamicSection offices={data.settings.offices ?? []} />
      <SiteGuide
        questions={data.questions}
        deploymentId={process.env.NEXT_PUBLIC_TAVUS_DEPLOYMENT_ID}
      />
    </PersonalizationProvider>
  );
}