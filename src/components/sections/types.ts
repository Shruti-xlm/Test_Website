import type {
  AiGreeting,
  CompanyInsightBlock,
  ProductDocument,
  SectionDocument,
} from "@/sanity/types";

export type SectionBlockData = {
  section: SectionDocument;
  products?: ProductDocument[];
  featuredProductIds?: string[];
  productBlurbs?: Record<string, string>;
  roleLabel?: string;
  companyInsight?: CompanyInsightBlock | null;
  roiDefaultTabId?: string | null;
  offices?: { name?: string; address?: string; phone?: string }[];
  greeting?: AiGreeting | null;
  surface?: "light" | "tint";
  researchOpener?: string | null;
  researchSourceLabel?: string | null;
  visitorGreeting?: string | null;
  heroBullets?: string[];
  heroSecondaryLabel?: string | null;
  heroSecondaryHref?: string | null;
  visitorProfile?: import("@/sanity/types").VisitorProfile | null;
  companyResearch?: import("@/sanity/types").CompanyResearchResult | null;
};