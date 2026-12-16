import type { SectionKind, SectionDocument } from "@/sanity/types";

export function sectionHasMinimumContent(kind: SectionKind, section: SectionDocument): boolean {
  switch (kind) {
    case "stats":
      return (section.stats?.length ?? 0) > 0;
    case "faq":
      return (section.faqs?.length ?? 0) > 0;
    case "testimonials":
      return (section.testimonials?.length ?? 0) > 0;
    case "insights":
      return (section.articles?.length ?? 0) > 0;
    case "howItWorks":
      return (section.steps?.length ?? 0) > 0;
    case "roi":
      return (section.roiTabs?.length ?? 0) > 0;
    case "products":
      return true;
    case "hero":
    case "cta":
    case "contact":
      return true;
    default:
      return true;
  }
}