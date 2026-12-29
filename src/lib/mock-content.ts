import type {
  PersonalizedContent,
  ProductDocument,
  Question,
  SectionDocument,
  SiteSettings,
} from "@/sanity/types";
import { resolvePersonalizedPage } from "@/lib/resolve-page";
import { applyThemeToLayout } from "@/lib/role-themes";
import { buildCiHomeLayout, ciSectionSurfaces } from "@/lib/ci-site-defaults";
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
    text:
      "Upcoming Speaking Session | PDA Virus Conference 2027 — Explore Session & Agenda",
    href: "https://www.continuousintelligence.ai/",
  },
  navbar: [
    { label: "About", href: "https://www.continuousintelligence.ai/about" },
    { label: "Partners", href: "https://www.continuousintelligence.ai/partners" },
    { label: "AI Apps", href: "#products" },
    { label: "Resources", href: "#insights" },
    { label: "More", href: "#faq" },
    { label: "Free Trial", href: "#contact", isButton: true },
    { label: "Contact Now", href: "#contact", isButton: true },
  ],
  footer: {
    tagline: "Streamline GxP processes using agentic AI",
    copyright: "© 2026 xLM LLC.",
    columns: [
      {
        heading: "Company",
        links: [
          { label: "About", href: "https://www.continuousintelligence.ai/about" },
          { label: "Partners", href: "https://www.continuousintelligence.ai/partners" },
          { label: "Trust Center", href: "#" },
          { label: "Careers", href: "#" },
        ],
      },
      {
        heading: "Resources",
        links: [
          { label: "Success Stories", href: "#customers" },
          { label: "Blogs", href: "#insights" },
          { label: "FAQs", href: "#faq" },
          { label: "Events", href: "#" },
        ],
      },
      {
        heading: "AI Apps",
        links: [
          { label: "cIV", href: "#products" },
          { label: "cTM", href: "#products" },
          { label: "cIGA", href: "#products" },
          { label: "cEMS", href: "#products" },
          { label: "cPdM", href: "#products" },
          { label: "cRPA", href: "#products" },
        ],
      },
    ],
    social: [
      { platform: "LinkedIn", url: "#" },
      { platform: "YouTube", url: "#" },
      { platform: "X", url: "#" },
    ],
  },
  offices: [
    {
      name: "USA Headquarters",
      address: "10151 Deerwood Park Blvd, Bldg 200-250\nJacksonville, FL 32256",
      phone: "+1 302-319-4827",
    },
    {
      name: "USA Northeast",
      address: "1055 Westlakes Drive, Suite 300\nBerwyn, Pennsylvania, USA",
      phone: "+1 484-238-6915",
    },
    {
      name: "India — Nashik",
      address:
        "Regus Uttam Towers, 411–412, 4th Floor\nSharanpur Link Rd., Nashik 422005",
      phone: "+91 81049 82660",
    },
    {
      name: "India — Mumbai",
      address: "Techno IT Park, 102, 1st Floor\nBorivali (W), Mumbai 400091",
      phone: "+91 81049 82660",
    },
  ],
  seo: {
    title: "Continuous Intelligence — Streamline GxP Processes Using AI",
    description:
      "Reimagine your GxP processes with Agentic AI. Validate faster, audit smarter, and stay inspection-ready with xLM Continuous Intelligence.",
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
    icon: "✓",
    shortValue:
      "Transform manual validation cycles into AI-powered parallel execution with automated IQ/OQ/PQ generation and full traceability.",
    bullets: ["URS generation", "Test automation", "Trace matrix"],
    roles: ["quality", "validation_eng"],
    interests: ["validation"],
    priority: 10,
  },
  {
    _id: "mock-cpdm",
    _type: "product",
    code: "cPdM",
    name: "Continuous Predictive Maintenance (cPdM)",
    icon: "⚙",
    shortValue: "Predict equipment failures before they impact GxP operations.",
    bullets: ["Sensor fusion", "Work orders", "Audit trail"],
    priority: 9,
  },
  {
    _id: "mock-ctm",
    _type: "product",
    code: "cTM",
    name: "Continuous Temperature Mapping (cTM)",
    icon: "🌡",
    shortValue: "Automated mapping studies with live telemetry and signed reports.",
    bullets: ["24/7 monitoring", "Excursion alerts", "Signed PDFs"],
    priority: 8,
  },
  {
    _id: "mock-crpa",
    _type: "product",
    code: "cRPA",
    name: "Continuous Robotic Process Automation (cRPA)",
    icon: "🤖",
    shortValue: "Governed bots for repetitive GxP workflows with human sign-off.",
    bullets: ["Browser bots", "Desktop bots", "Evidence capture"],
    priority: 7,
  },
  {
    _id: "mock-ciga",
    _type: "product",
    code: "cIGA",
    name: "Continuous Intelligent GxP Auditor (cIGA)",
    icon: "📋",
    shortValue: "Structured audits with AI risk scoring and export-ready findings.",
    bullets: ["Vendor audits", "CAPA links", "Benchmarks"],
    priority: 6,
  },
  {
    _id: "mock-cems",
    _type: "product",
    code: "cEMS",
    name: "Continuous Environmental Monitoring System (cEMS)",
    icon: "📡",
    shortValue: "Environmental monitoring with automated logging and compliance.",
    bullets: ["Live dashboards", "Alarm routing", "21 CFR Part 11"],
    priority: 5,
  },
];

export const MOCK_SECTIONS: SectionDocument[] = [
  base("mock-hero", "hero", {
    heading: "Validate Faster. Audit Smarter.|Stay Inspection-Ready.",
    subheading:
      "Reimagine your GxP processes with Agentic AI — high ROI (<90 days) with human-in-the-loop only for review and approvals.",
    ctaPrimary: { label: "Book a Demo", href: "#contact" },
    ctaSecondary: { label: "Learn More", href: "#how" },
  }),
  base("mock-products", "products", {
    heading: "AI Apps for GxP Operations",
    subheading: "Explore monitoring, validation, and audit modules built for regulated teams.",
  }),
  base("mock-how", "howItWorks", {
    heading: "How We Work",
    subheading: "From your first review to ongoing audit readiness in three steps.",
    steps: [
      {
        number: "Step one",
        title: "Assess",
        description:
          "We review your current GxP processes to identify where validation cycles are slowest, where audit coverage is inconsistent, and where data integrity carries the most inspection risk.",
      },
      {
        number: "Step two",
        title: "Deploy",
        description:
          "Your selected apps go live within your environment. Each one generates evidence, enforces traceability, and routes decisions to the right approvers from day one.",
      },
      {
        number: "Step three",
        title: "Manage",
        description:
          "Continuous Intelligence monitors validation status, audit schedules, and data integrity on an ongoing basis. Deviations are flagged early. Records stay export-ready.",
        badge: "Always on",
      },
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
    heading: "Proven ROI|Across GxP Operations",
    subheading:
      "Illustrative outcomes from regulated teams using xLM AI apps — not guarantees for your organization.",
    roiTabs: [
      {
        tabLabel: "Validation & Quality: cIV",
        headlineStat: "90%+ validation cost savings (illustrative)",
        before: [
          { label: "4–8 week cycles", detail: "Manual bottlenecks slow every release" },
          { label: "$50K–$200K per cycle", detail: "Rework and documentation gaps" },
          { label: "80% manual work", detail: "Teams stretched beyond capacity" },
        ],
        after: [
          { label: "Hours, not weeks", detail: "AI-powered parallel execution" },
          { label: "90%+ cost savings", detail: "ROI realized in under 3 months (illustrative)" },
          { label: "Full IQ/OQ/PQ", detail: "Automated traceability matrix" },
        ],
      },
      {
        tabLabel: "Monitoring: cEMS + cTM",
        headlineStat: "24/7 automated monitoring (illustrative)",
        before: [
          { label: "Manual logging", detail: "Prone to human data entry errors" },
          { label: "Late detection", detail: "Issues caught only post-study" },
          { label: "High labor costs", detail: "Resource-intensive monitoring" },
        ],
        after: [
          { label: "24/7 automated", detail: "Zero manual data input required" },
          { label: "85% less effort", detail: "Full compliance maintained (illustrative)" },
          { label: "70% cost reduction", detail: "AI-driven efficiency savings (illustrative)" },
        ],
      },
      {
        tabLabel: "GxP Audit: cIGA",
        headlineStat: "3x more audits (illustrative)",
        before: [
          { label: "4–6 week cycles", detail: "Manual evidence & reporting" },
          { label: "SME bottlenecks", detail: "Dependent on key personnel" },
          { label: "Coverage gaps", detail: "Critical findings missed" },
        ],
        after: [
          { label: "3x more audits", detail: "Same team, triple throughput (illustrative)" },
          { label: "80% less effort", detail: "AI-powered risk scoring (illustrative)" },
          { label: "Zero gaps", detail: "Complete structured coverage" },
        ],
      },
    ],
  }),
  base("mock-stats", "stats", {
    stats: [
      { value: "Hours", label: "Validation cycles (illustrative)" },
      { value: "90%+", label: "Cost savings (illustrative)" },
    ],
  }),
  base("mock-customers", "testimonials", {
    heading: "Trusted By|Industry Leaders",
    subheading:
      "Leading pharmaceutical, biotechnology, and life sciences organizations rely on xLM to accelerate compliance, modernize validation, and drive operational excellence.",
    logos: ["Pharma", "Biotech", "Med device", "CDMO"],
    testimonials: [
      {
        quote:
          "xLM teams' depth of expertise in IT GxP compliance and their toolsets that automate labor-intensive validation procedures have proved extremely valuable for our organization.",
        name: "Thena Alagappan",
        title: "Head of IT",
        company: "SCA Pharmaceuticals",
      },
      {
        quote:
          "Faster validation delivery with audit-ready evidence — our reviewers spend time on decisions, not document hunting.",
        name: "Jordan Ellis",
        title: "Director of Quality",
        company: "Demo Pharma Co",
      },
    ],
  }),
  base("mock-insights", "insights", {
    heading: "Insights From|Industry Experts",
    subheading:
      "Expert perspectives on AI, quality, compliance, manufacturing, validation, and digital transformation.",
    articles: [
      {
        category: "cIV",
        title: "Beyond Automation: GxP Agentic Validation Lifecycle",
        excerpt:
          "Discover how xLM cIV connects AI-powered requirements generation, risk assessment, automated testing, TPE reporting, traceability, and compliance.",
        href: "#",
      },
      {
        category: "cIV",
        title: "cIV: Connecting AI Validation and Compliance",
        excerpt:
          "From requirements to signed validation documents — intelligence, governance, and measurable outcomes.",
        href: "#",
      },
      {
        category: "cTM",
        title: "AI Hype vs. Proof: GxP Validation, Mapping, and Audits",
        excerpt:
          "Where AI delivers real value in validation and mapping — not just faster automation, but measurable difference.",
        href: "#",
      },
    ],
  }),
  base("mock-faq", "faq", {
    heading: "Questions We Hear Most",
    subheading: "Quick answers on continuous validation, cIV, and xLM quality systems.",
    faqs: [
      {
        question: "What is Continuous Validation?",
        answer:
          "Continuous validation is documented evidence that an application not only met acceptance criteria at go-live, but continues to meet them — reducing inspection risk between releases.",
      },
      {
        question: "Does xLM have a robust Quality Management System (QMS)?",
        answer:
          "xLM operates under a documented QMS aligned to regulated software practices. Details are available in the Trust Center (demo reference).",
      },
      {
        question: "What is cIV and how does it bring value to software validation?",
        answer:
          "cIV automates URS creation, intelligent test cases, and executed protocols with traceability — keeping humans in the loop for review and sign-off.",
      },
      {
        question: "How does cIV use AI to automate software validation?",
        answer:
          "Agentic workflows draft requirements and tests from context, execute against applications, and package evidence for qualified reviewers to approve.",
      },
    ],
  }),
  base("mock-cta", "cta", {
    heading: "Transform Compliance Into Competitive Advantage",
    subheading: "Reimagine your GxP processes with Agentic AI — high ROI (<90 days).",
    ctaPrimary: { label: "Schedule a Demo", href: "#contact" },
    ctaSecondary: { label: "Free Trial", href: "#contact" },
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
  const ciLayout = buildCiHomeLayout(resolved.sections);
  const { layout, surfaces } = applyThemeToLayout(resolved.sectionLayout, {});
  const useCi = ciLayout.length > 0;
  return {
    sections: resolved.sections,
    sectionLayout: useCi ? ciLayout : layout,
    sectionSurfaces: useCi ? ciSectionSurfaces(ciLayout) : surfaces,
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