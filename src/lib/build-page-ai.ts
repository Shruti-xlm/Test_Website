import { composePageForVisitor } from "@/lib/page-composer";
import type {
  CompanyResearchResult,
  ProductDocument,
  SectionDocument,
  SiteSettings,
  VisitorProfile,
} from "@/sanity/types";

export type AiBuildResult = Awaited<ReturnType<typeof composePageForVisitor>>;

export async function buildPageWithAi(
  profile: VisitorProfile,
  sections: SectionDocument[],
  products: ProductDocument[],
  options?: {
    settings?: SiteSettings | null;
    skipCache?: boolean;
    companyResearch?: CompanyResearchResult | null;
  },
): Promise<AiBuildResult> {
  return composePageForVisitor({
    profile,
    sections,
    products,
    settings: options?.settings,
    skipCache: options?.skipCache,
    companyResearch: options?.companyResearch,
  });
}