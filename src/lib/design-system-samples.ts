import { MOCK_PRODUCTS, MOCK_SECTIONS } from "@/lib/mock-content";
import type { SectionBlockData } from "@/components/sections/types";

export const sampleOffices = [
  { name: "Boston, MA (HQ)", address: "100 Example Ave", phone: "+1 555-0100" },
];

export function sampleBlock(kind: SectionBlockData["section"]["kind"]): SectionBlockData {
  const section = MOCK_SECTIONS.find((s) => s.kind === kind) ?? MOCK_SECTIONS[0];
  return {
    section,
    products: kind === "products" ? MOCK_PRODUCTS : undefined,
    roiDefaultTabId: null,
    offices: kind === "contact" ? sampleOffices : undefined,
    greeting: kind === "hero" ? { headline: section.heading ?? "", intro: section.subheading ?? "" } : null,
  };
}