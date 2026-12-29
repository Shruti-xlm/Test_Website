import type { SanityImageSource } from "@sanity/image-url";
import type { RoleSelectionValue } from "@/lib/roles";

export type { RoleSelectionValue, VisitorRoleValue } from "@/lib/roles";

export const SECTION_ORDER = [
  "hero",
  "products",
  "howItWorks",
  "roi",
  "stats",
  "testimonials",
  "insights",
  "faq",
  "cta",
  "contact",
] as const;

export type SectionKind = (typeof SECTION_ORDER)[number];

export interface Taggable {
  roles?: string[];
  interests?: string[];
  industries?: string[];
  isDefault?: boolean;
  priority?: number;
}

export interface CtaLink {
  label?: string;
  href?: string;
}

export interface SectionDocument extends Taggable {
  _id: string;
  _type: "section";
  title?: string;
  kind: SectionKind;
  heading?: string;
  subheading?: string;
  image?: SanityImageSource;
  ctaPrimary?: CtaLink;
  ctaSecondary?: CtaLink;
  steps?: HowStep[];
  roiTabs?: RoiTab[];
  stats?: StatItem[];
  logos?: string[];
  testimonials?: Testimonial[];
  articles?: ArticleCard[];
  faqs?: FaqItem[];
}

export interface HowStep {
  number?: string;
  title?: string;
  description?: string;
  badge?: string;
}

export interface RoiTab {
  tabLabel?: string;
  headlineStat?: string;
  before?: { label?: string; detail?: string }[];
  after?: { label?: string; detail?: string }[];
  roles?: string[];
  interests?: string[];
  industries?: string[];
}

export interface StatItem {
  value?: string;
  label?: string;
}

export interface Testimonial {
  quote?: string;
  name?: string;
  title?: string;
  company?: string;
}

export interface ArticleCard {
  category?: string;
  title?: string;
  excerpt?: string;
  href?: string;
}

export interface FaqItem {
  question?: string;
  answer?: string;
}

export interface ProductDocument extends Taggable {
  _id: string;
  _type: "product";
  name: string;
  code?: string;
  icon?: string;
  shortValue?: string;
  bullets?: string[];
}

export interface NavItem {
  label: string;
  href: string;
  isButton?: boolean;
}

export type SiteLogo = SanityImageSource & { alt?: string };

export interface SiteSettings {
  siteName?: string;
  logo?: SiteLogo;
  announcement?: {
    show?: boolean;
    text?: string;
    href?: string;
  };
  navbar?: NavItem[];
  footer?: {
    tagline?: string;
    copyright?: string;
    columns?: { heading?: string; links?: { label?: string; href?: string }[] }[];
    social?: { platform?: string; url?: string }[];
  };
  offices?: { name?: string; address?: string; phone?: string }[];
  seo?: {
    title?: string;
    description?: string;
  };
}

export type QuestionType = "single" | "multi" | "text";
export type QuestionKey =
  | "name"
  | "company"
  | "email"
  | "companyAbout"
  | "recentFocus"
  | "role"
  | "interests"
  | "industry"
  | "lookingFor"
  | (string & {});

export interface Question {
  _id: string;
  _type: "question";
  order: number;
  key?: QuestionKey;
  text?: string;
  type?: QuestionType;
  required?: boolean;
  options?: { label: string; value: string }[];
}

export interface VisitorProfile {
  name?: string;
  company?: string;
  /** Client-only lead capture; never persisted or sent to AI. */
  email?: string;
  companyDomain?: string | null;
  companyAbout?: string;
  recentFocus?: string;
  role?: RoleSelectionValue;
  interests?: string[];
  industry?: string;
  lookingFor?: string;
  suggestedModules?: string[];
  /** HubSpot/Apollo CRM narrative for AI and Tavus product matching. */
  crmSummary?: string;
  enrichmentSource?: "hubspot" | "apollo" | "domain_guess";
}

export interface CompanyVerifiedContext {
  headline: string;
  summary: string;
  sourceUrl: string;
  sourceTitle: string;
  date?: string;
  activityType?: string;
}

export interface CompanyInsightCard {
  productCode: string;
  productName?: string;
  productDescription?: string;
  why?: string;
  ctaLabel?: string;
  productAnchor?: string;
  /** @deprecated Legacy news card fields — use verifiedContext on the block */
  headline?: string;
  type?: string;
  date?: string;
  sourceUrl?: string;
  sourceTitle?: string;
  helpLine?: string;
}

export interface CompanyInsightBlock {
  company: string;
  sectionTitle: string;
  summary: string;
  verifiedContext: CompanyVerifiedContext | null;
  cards: CompanyInsightCard[];
}

export interface CompanyResearchBridge {
  signalIndex: number;
  product: string;
  why: string;
  ctaLabel: string;
}

export type CompanyInsightResearchStatus = "verified" | "no_news" | "unavailable";

export interface CompanyResearchInternalEvidence {
  newsHeadline: string;
  newsSummary: string;
  sourceUrl: string;
  sourceTitle: string;
  publishedDate?: string;
  verifiedFact: string;
}

export interface CompanyPersonalizationContext {
  companyName: string;
  industry?: string;
  roleLabel?: string;
  interests: string[];
  activityType?: string;
  opportunityMessage?: string;
  researchAvailable: boolean;
  recommendedProductIds: string[];
  internalEvidence?: CompanyResearchInternalEvidence;
}

export interface CompanyInsightRecommendation {
  product: string;
  productId: string;
  productCode?: string;
  productDescription?: string;
  why: string;
  linkLabel: string;
  href: string;
}

export interface CompanyInsightPayload {
  opportunityMessage: string;
  observation: string;
  implication: string;
  newsHeadline: string;
  newsSummary: string;
  publishedDate?: string;
  sourcePublisher?: string;
  sourceUrl: string;
  sourceTitle: string;
  activityType?: string;
  researchStatus: CompanyInsightResearchStatus;
  internalEvidence?: CompanyResearchInternalEvidence;
  recommendations: CompanyInsightRecommendation[];
  followUp: string;
  formattedMarkdown: string;
}

export interface CompanyResearchResult {
  companyFound: boolean;
  summary: string;
  signals: {
    headline: string;
    type: string;
    date?: string;
    sourceUrl: string;
    sourceTitle: string;
  }[];
  relevantNeeds: string[];
  confidence?: "high" | "medium" | "low";
  opener?: string;
  bridge?: CompanyResearchBridge[];
  followUpQuestion?: string;
  insight?: CompanyInsightPayload;
  reason?:
    | "quota"
    | "timeout"
    | "error"
    | "search_unavailable"
    | "rate_limited"
    | "disabled";
}

/** @deprecated use VisitorProfile */
export type PersonalizationPayload = VisitorProfile;

export interface AiGreeting {
  headline: string;
  intro: string;
}

export interface SectionLayoutPick {
  id: string;
  kind: SectionKind;
  variant: string;
}

export interface PersonalizedContent {
  sections: SectionDocument[];
  sectionLayout: SectionLayoutPick[];
  products: ProductDocument[];
  productOrder: string[];
  featuredProducts: string[];
  productBlurbs: Record<string, string>;
  roiDefaultTabId: string | null;
  greeting: AiGreeting | null;
  sectionSurfaces?: Record<string, "light" | "tint">;
  companyInsight?: CompanyInsightBlock | null;
  companyResearch?: CompanyResearchResult | null;
}

export interface PagePlanDebug {
  sections: {
    kind: SectionKind;
    variant: string;
    atomIds: string[];
    heading: string;
    subheading: string;
  }[];
  productOrder: string[];
  featuredProducts: string[];
  productBlurbs: Record<string, string>;
  greeting: AiGreeting;
}

export interface BuildPageResponse {
  sections: SectionDocument[];
  sectionLayout: SectionLayoutPick[];
  products: ProductDocument[];
  productOrder: string[];
  featuredProducts: string[];
  productBlurbs: Record<string, string>;
  roiDefaultTabId: string | null;
  greeting: AiGreeting;
  companyInsight?: CompanyInsightBlock | null;
  companyResearch?: CompanyResearchResult | null;
  sectionSurfaces?: Record<string, "light" | "tint">;
  plan?: PagePlanDebug;
  atomIdsUsed?: string[];
  atomIdsSelected?: string[];
  cached?: boolean;
  aiError?: boolean;
  error?: string;
}

/** Bump when stored page shape or CMS brand changes (clears stale client cache). */
export const PAGE_STORAGE_VERSION = 5;

export const STORAGE_KEYS = {
  profile: "xlm-profile",
  pageState: "xlm-page-state",
  pageStateVersion: "xlm-page-state-version",
} as const;

/** Stable tab key for ROI UI — matches seeded tabLabel strings */
export function roiTabKey(tab: RoiTab): string {
  return tab.tabLabel?.trim() ?? "";
}