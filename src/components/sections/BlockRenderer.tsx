import type { SectionKind } from "@/sanity/types";
import { coerceVariant } from "@/lib/section-registry";
import type { SectionBlockData } from "./types";
import { HeroCentered, HeroCi, HeroSplit, HeroWithStats } from "./blocks/hero";
import {
  ProductsFeatured,
  ProductsFeaturedPlusGrid,
  ProductsGrid,
  ProductsList,
  ProductsTabs,
} from "./blocks/products";
import { HowSteps, HowTimeline } from "./blocks/how";
import { RoiBeforeAfterCards, RoiTabs } from "./blocks/roi";
import { StatsCards, StatsStrip } from "./blocks/stats";
import { TestimonialsCarousel, TestimonialsGrid } from "./blocks/testimonials";
import {
  InsightsCards,
  InsightsCompanyInsight,
  InsightsFeatured,
} from "./blocks/insights";
import { FaqAccordion, FaqTwoColumn } from "./blocks/faq";
import { CtaBand, CtaCard } from "./blocks/cta";
import { ContactOfficesPlusForm } from "./blocks/contact";

export function BlockRenderer({
  kind,
  variant,
  data,
}: {
  kind: SectionKind;
  variant: string;
  data: SectionBlockData;
}) {
  const v = coerceVariant(kind, variant);

  switch (kind) {
    case "hero":
      if (v === "ci") return <HeroCi data={data} />;
      if (v === "centered") return <HeroCentered data={data} />;
      if (v === "withStats") return <HeroWithStats data={data} />;
      return <HeroSplit data={data} />;
    case "products":
      if (v === "tabs") return <ProductsTabs data={data} />;
      if (v === "products-featured") return <ProductsFeatured data={data} />;
      if (v === "featuredPlusGrid") return <ProductsFeaturedPlusGrid data={data} />;
      if (v === "list") return <ProductsList data={data} />;
      return <ProductsGrid data={data} />;
    case "howItWorks":
      return v === "timeline" ? <HowTimeline data={data} /> : <HowSteps data={data} />;
    case "roi":
      return v === "beforeAfterCards" ? (
        <RoiBeforeAfterCards data={data} />
      ) : (
        <RoiTabs data={data} />
      );
    case "stats":
      return v === "cards" ? <StatsCards data={data} /> : <StatsStrip data={data} />;
    case "testimonials":
      return v === "grid" ? (
        <TestimonialsGrid data={data} />
      ) : (
        <TestimonialsCarousel data={data} />
      );
    case "insights":
      if (v === "company-insight") return <InsightsCompanyInsight data={data} />;
      return v === "featured" ? <InsightsFeatured data={data} /> : <InsightsCards data={data} />;
    case "faq":
      return v === "twoColumn" ? <FaqTwoColumn data={data} /> : <FaqAccordion data={data} />;
    case "cta":
      return v === "card" ? <CtaCard data={data} /> : <CtaBand data={data} />;
    case "contact":
      return <ContactOfficesPlusForm data={data} />;
    default:
      return null;
  }
}