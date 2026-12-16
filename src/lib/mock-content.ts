import type {
  PersonalizedContent,
  ProductDocument,
  Question,
  SectionDocument,
  SiteSettings,
} from "@/sanity/types";
import { resolvePersonalizedPage } from "@/lib/resolve-page";
import { applyThemeToLayout } from "@/lib/role-themes";
import { ROLE_CHAT_OPTIONS } from "@/lib/roles";
import {
  sanitizeProducts,
  sanitizeSections,
  scrubLegacyBrandJson,
} from "@/lib/cms-sanitize";

/** Fallback when Sanity returns empty — mirrors seed shape */
export const MOCK_SETTINGS: SiteSettings = {
  siteName: "xLM Continuous Intelligence",
  announcement: {
    show: true,
    text: "New: AI-powered continuous validation with cIV",
    href: "#insights",
  },
  navbar: [
    { label: "Products", href: "#products" },
    { label: "How it works", href: "#how" },
    { label: "ROI", href: "#roi" },
    { label: "Customers", href: "#customers" },
    { label: "Insights", href: "#insights" },
    { label: "Contact", href: "#contact" },
    { label: "Book a demo", href: "#contact", isButton: true },
  ],
  footer: {
    tagline: "Streamline GxP processes using agentic AI",
    copyright: "© 2026 xLM LLC. All rights reserved.",
    columns: [
      {
        heading: "Products",
        links: [
          { label: "cIV", href: "#products" },
          { label: "cEMS", href: "#products" },
        ],
      },
    ],
    social: [
      { platform: "LinkedIn", url: "#" },
      { platform: "YouTube", url: "#" },
    ],
  },
  offices: [
    { name: "USA HQ", address: "Jacksonville, FL", phone: "+1 000-000-0000" },
  ],
  seo: {
    title: "xLM Continuous Intelligence",
    description: "GxP AI automation",
  },
};

const base = (
  id: string,
  kind: SectionDocument["kind"],
  extra: Partial<SectionDocument> = {},
): SectionDocument => ({
  _id: id,
  _type: "section",
  kind,
  isDefault: true,
  ...extra,
});

export const MOCK_PRODUCTS: ProductDocument[] = [
  {
    _id: "mock-civ",
    _type: "product",
    code: "cIV",
    name: "Continuous Intelligent Validation (cIV)",
    icon: "✅",
    shortValue: "Automates URS, test cases and execution",
    bullets: ["URS", "IQ/OQ/PQ", "Traceability"],
    roles: ["quality", "validation_eng"],
    interests: ["validation"],
    priority: 10,
  },
];

export const MOCK_SECTIONS: SectionDocument[] = [
  base("mock-hero", "hero", {
    heading: "Streamline GxP Processes Using AI",
    subheading:
      "Validation, monitoring and audits on autopilot, always inspection-ready.",
    ctaPrimary: { label: "Book a demo", href: "#contact" },
    ctaSecondary: { label: "Explore products", href: "#products" },
  }),
  base("mock-products", "products", {
    heading: "One platform for GxP automation",
  }),
  base("mock-how", "howItWorks", {
    heading: "How we work",
    steps: [
      { number: "01", title: "Discover", description: "Map risks and gaps." },
      { number: "02", title: "Automate", description: "Deploy AI modules." },
      { number: "03", title: "Assure", description: "Operate continuously.", badge: "Always On" },
    ],
  }),
  {
    _id: "mock-how-quality",
    _type: "section",
    kind: "howItWorks",
    roles: ["quality"],
    priority: 10,
    heading: "Inspection-ready in three moves",
    steps: [
      {
        number: "01",
        title: "Assess",
        description: "Map open findings and data integrity exposure.",
      },
      {
        number: "02",
        title: "Govern",
        description: "Automate evidence capture across quality systems.",
      },
      {
        number: "03",
        title: "Assure",
        description: "Keep audit packs continuously reviewable.",
        badge: "Always on",
      },
    ],
  },
  {
    _id: "mock-how-interest-compliance",
    _type: "section",
    kind: "howItWorks",
    interests: ["compliance"],
    priority: 12,
    heading: "Audit-ready compliance without the scramble",
    steps: [
      {
        number: "01",
        title: "Assess",
        description: "Prioritize GxP risk areas before inspections.",
      },
      {
        number: "02",
        title: "Govern",
        description: "Close gaps with controlled workflows and CAPA links.",
      },
      {
        number: "03",
        title: "Assure",
        description: "Monitor remediation and evidence status continuously.",
        badge: "Always on",
      },
    ],
  },
  base("mock-roi", "roi", {
    roiTabs: [
      {
        tabLabel: "Validation & Quality: cIV",
        headlineStat: "90%+ Validation Cost Savings",
        before: [{ label: "Weeks", detail: "Manual cycles" }],
        after: [{ label: "Hours", detail: "AI-assisted" }],
      },
    ],
  }),
  base("mock-stats", "stats", {
    stats: [
      { value: "Hours", label: "Validation cycles" },
      { value: "90%+", label: "Cost savings" },
    ],
  }),
  base("mock-customers", "testimonials", {
    logos: ["Pharma Co", "BioLab Inc"],
    testimonials: [
      {
        quote: "Faster validation delivery.",
        name: "Jordan Ellis",
        title: "Director of Quality",
        company: "Pharma Co",
      },
    ],
  }),
  base("mock-insights", "insights", {
    articles: [
      {
        category: "Validation",
        title: "What is continuous validation?",
        excerpt: "Overview for QA leaders.",
        href: "#",
      },
    ],
  }),
  base("mock-faq", "faq", {
    faqs: [
      {
        question: "What is xLM?",
        answer: "GxP automation platform (demo).",
      },
    ],
  }),
  base("mock-cta", "cta", {
    heading: "See Continuous Intelligence on your process",
    ctaPrimary: { label: "Book a demo", href: "#contact" },
  }),
  base("mock-contact", "contact", {
    heading: "Get in touch",
  }),
];

export const MOCK_QUESTIONS: Question[] = [
  {
    _id: "mock-q-role",
    _type: "question",
    order: 1,
    key: "role",
    text: "What is your primary role?",
    type: "single",
    required: true,
    options: [...ROLE_CHAT_OPTIONS],
  },
  {
    _id: "mock-q-interests",
    _type: "question",
    order: 2,
    key: "interests",
    text: "Which topics matter most? (pick all that apply)",
    type: "multi",
    required: true,
    options: [
      { label: "Faster validation", value: "validation" },
      { label: "Monitoring", value: "monitoring" },
      { label: "Audit & compliance", value: "compliance" },
      { label: "Cost savings", value: "cost" },
    ],
  },
  {
    _id: "mock-q-industry",
    _type: "question",
    order: 3,
    key: "industry",
    text: "Which industry are you in?",
    type: "single",
    required: true,
    options: [
      { label: "Pharma", value: "pharma" },
      { label: "Biotech", value: "biotech" },
      { label: "Medical devices", value: "meddevice" },
      { label: "CDMO / CRO", value: "cdmo" },
    ],
  },
  {
    _id: "mock-q-looking",
    _type: "question",
    order: 4,
    key: "lookingFor",
    text: "What are you hoping to solve? (optional)",
    type: "text",
    required: false,
  },
];

export function withMockFallback(
  settings: SiteSettings | null,
  sections: SectionDocument[],
  products: ProductDocument[],
  questions: Question[],
) {
  const hasSettings = Boolean(settings?.siteName ?? settings?.navbar?.length);
  const resolvedSections = sections.length
    ? sanitizeSections(sections)
    : MOCK_SECTIONS;
  const resolvedProducts = products.length
    ? sanitizeProducts(products)
    : MOCK_PRODUCTS;
  return {
    settings: hasSettings
      ? scrubLegacyBrandJson(settings as SiteSettings)
      : MOCK_SETTINGS,
    sections: resolvedSections,
    products: resolvedProducts,
    questions: questions.length ? questions : MOCK_QUESTIONS,
  };
}

export function defaultPageContent(
  sections: SectionDocument[],
  products: ProductDocument[],
): PersonalizedContent {
  const resolved = resolvePersonalizedPage(sections, products, {});
  const { layout, surfaces } = applyThemeToLayout(resolved.sectionLayout, {});
  return {
    sections: resolved.sections,
    sectionLayout: layout,
    sectionSurfaces: surfaces,
    products: resolved.products,
    productOrder: resolved.productOrder,
    featuredProducts: resolved.featuredProducts,
    productBlurbs: resolved.productBlurbs,
    roiDefaultTabId: resolved.roiDefaultTabId,
    greeting: null,
    companyInsight: null,
    companyResearch: null,
  };
}