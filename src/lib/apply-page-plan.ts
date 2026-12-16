import type {
  ProductDocument,
  SectionDocument,
  SectionKind,
  SectionLayoutPick,
  VisitorProfile,
} from "@/sanity/types";
import type { ContentAtom, ContentLibrary } from "@/lib/content-library";
import type { PagePlan } from "@/lib/page-plan";
import { pickRoiDefaultTab, resolveSectionsForProfile } from "@/lib/scoring";
import { applyThemeToLayout, defaultVariantForKind } from "@/lib/role-themes";
import { coerceVariant } from "@/lib/section-registry";
import { clampWords } from "@/lib/page-plan";
import {
  orderProductsByIds,
  resolveProductOrder,
  defaultProductBlurbs,
} from "@/lib/role-products";
import {
  fillArticles,
  fillFaqs,
  fillStats,
  fillSteps,
  fillTestimonials,
  parseStatFromAtom,
} from "@/lib/section-content";
import { personalizeHowItWorksSection } from "@/lib/how-it-works";

function templateForKind(
  catalog: SectionDocument[],
  kind: SectionKind,
  profile: VisitorProfile,
): SectionDocument {
  const resolved = resolveSectionsForProfile(catalog, profile).find(
    (s) => s.kind === kind,
  );
  const fallback =
    catalog.find((s) => s.kind === kind && s.isDefault) ??
    catalog.find((s) => s.kind === kind);
  const base = fallback ?? ({
    _id: `fallback-${kind}`,
    _type: "section",
    kind,
  } as SectionDocument);
  return resolved ? { ...base, ...resolved } : base;
}

function atomsForSection(atoms: ContentAtom[], ids: string[]): ContentAtom[] {
  const set = new Set(ids);
  return atoms.filter((a) => set.has(a.id));
}

function mergeLocked(into: string, atom: ContentAtom): string {
  if (atom.locked) return atom.text;
  return into;
}

function applyAtomsToSection(
  base: SectionDocument,
  sectionAtoms: ContentAtom[],
  planHeading: string,
  planSubheading: string,
): SectionDocument {
  const next: SectionDocument = {
    ...base,
    heading: clampWords(planHeading || base.heading || "", 10),
    subheading: clampWords(planSubheading || base.subheading || "", 25),
  };

  const stats = sectionAtoms.filter((a) => a.type === "stat");
  const faqs = sectionAtoms.filter((a) => a.type === "faq");
  const proofs = sectionAtoms.filter((a) => a.type === "proof");
  const features = sectionAtoms.filter((a) => a.type === "feature");
  const ctas = sectionAtoms.filter((a) => a.type === "cta");

  if (base.kind === "stats" || base.kind === "hero") {
    const parsed =
      stats.length > 0
        ? stats.slice(0, 4).map((a, i) => parseStatFromAtom(a, i, base.stats))
        : (base.stats ?? []);
  const targetMin = base.kind === "hero" ? 3 : 4;
    next.stats = fillStats(parsed, base.stats, targetMin);
  }

  if (base.kind === "faq") {
    const mapped =
      faqs.length > 0
        ? faqs.slice(0, 6).map((a) => {
      if (a.locked) {
        const [q, ...rest] = a.text.split("\n");
        return { question: q, answer: rest.join("\n") || a.text };
      }
      const [q, ...rest] = a.text.split("\n");
      return {
        question: a.meta?.question ?? q,
        answer: rest.join(" ").trim() || base.faqs?.[0]?.answer,
      };
    })
        : (base.faqs ?? []);
    next.faqs = fillFaqs(mapped, base.faqs, 4);
  }

  if (base.kind === "testimonials") {
    const mapped =
      proofs.length > 0
        ? proofs.slice(0, 3).map((a) => {
      const parts = a.text.split(" | ");
      return {
        quote: parts[0]?.replace(/^"+|"+$/g, "") ?? a.text,
        name: parts[1] ?? base.testimonials?.[0]?.name,
        title: parts[2],
        company: parts[3],
      };
    })
        : (base.testimonials ?? []);
    next.testimonials = fillTestimonials(mapped, base.testimonials, 2);
    next.logos = base.logos?.length ? base.logos : next.logos;
  }

  if (base.kind === "howItWorks") {
    const baseSteps = base.steps ?? [];
    const mapped = baseSteps.map((step, i) => {
      const atom =
        features.find((a) => a.meta?.step === step.number) ?? features[i];
      if (!atom) return step;
      const [title, description] = atom.text.split(" — ");
      return {
        ...step,
        number: step.number ?? String(i + 1).padStart(2, "0"),
        title: atom.locked ? atom.text.split("\n")[0] : (title?.trim() || step.title),
        description:
          description?.trim() ||
          (atom.locked ? atom.text : step.description),
        badge: step.badge,
      };
    });
    next.steps = fillSteps(mapped.length ? mapped : baseSteps, baseSteps, 3);
  }

  if (ctas.length && (base.kind === "cta" || base.kind === "hero")) {
    const label = mergeLocked(ctas[0].text, ctas[0]);
    next.ctaPrimary = {
      label: label.slice(0, 48),
      href: ctas[0].meta?.href ?? base.ctaPrimary?.href ?? "#contact",
    };
  }

  if (base.kind === "insights") {
    const articles = sectionAtoms.filter((a) => a.meta?.kind === "insights");
    const mapped =
      articles.length > 0
        ? articles.slice(0, 3).map((a) => {
        const [category, title, excerpt] = a.text.split(" — ");
        return {
          category,
          title: title ?? a.text.slice(0, 80),
          excerpt: excerpt ?? a.text,
          href: "#",
        };
      })
        : (base.articles ?? []);
    next.articles = fillArticles(mapped, base.articles, 3);
  }

  return next;
}

export function materializePageFromPlan(input: {
  plan: PagePlan;
  catalog: SectionDocument[];
  products: ProductDocument[];
  profile: VisitorProfile;
  library: ContentLibrary;
}): {
  sections: SectionDocument[];
  sectionLayout: SectionLayoutPick[];
  sectionSurfaces: Record<string, "light" | "tint">;
  products: ProductDocument[];
  productOrder: string[];
  featuredProducts: string[];
  productBlurbs: Record<string, string>;
  roiDefaultTabId: string | null;
  atomIdsUsed: string[];
} {
  const usedIds = new Set<string>();
  const sections: SectionDocument[] = [];
  const layout: SectionLayoutPick[] = [];

  for (const item of input.plan.sections) {
    const template = templateForKind(input.catalog, item.kind, input.profile);
    const sectionAtoms = atomsForSection(
      input.library.atoms,
      item.atomIds.filter((id) => {
        if (!input.library.byId.has(id)) return false;
        usedIds.add(id);
        return true;
      }),
    );
    let built = applyAtomsToSection(
      template,
      sectionAtoms,
      item.heading,
      item.subheading,
    );
    if (built.kind === "howItWorks") {
      const featuredPreview =
        input.plan.featuredProducts?.length === 2
          ? input.plan.featuredProducts
          : resolveProductOrder(input.profile, input.products, input.plan.productOrder).slice(0, 2);
      const blurbs = {
        ...defaultProductBlurbs(input.products, input.plan.productOrder),
        ...input.plan.productBlurbs,
      };
      built = personalizeHowItWorksSection(
        built,
        input.profile,
        input.products,
        featuredPreview,
        blurbs,
      );
    }
    built._id = `${built._id}::plan`;
    sections.push(built);
    layout.push({
      id: built._id,
      kind: item.kind,
      variant: coerceVariant(
        item.kind,
        item.variant || defaultVariantForKind(item.kind, input.profile),
      ),
    });
  }

  const contact =
    input.catalog.find((s) => s.kind === "contact" && s.isDefault) ??
    input.catalog.find((s) => s.kind === "contact");
  if (contact) {
    sections.push(contact);
    layout.push({
      id: contact._id,
      kind: "contact",
      variant: "officesPlusForm",
    });
  }

  const { layout: themedLayout, surfaces } = applyThemeToLayout(
    layout,
    input.profile,
  );

  const productOrder = resolveProductOrder(
    input.profile,
    input.products,
    input.plan.productOrder,
  );
  const featuredProducts =
    input.plan.featuredProducts?.length === 2 &&
    input.plan.featuredProducts.every((id) => productOrder.includes(id))
      ? input.plan.featuredProducts
      : productOrder.slice(0, 2);
  const productBlurbs = {
    ...defaultProductBlurbs(input.products, productOrder),
    ...input.plan.productBlurbs,
  };
  const ordered = orderProductsByIds(input.products, productOrder);

  const roiSection = sections.find((s) => s.kind === "roi");
  const roiDefaultTabId = pickRoiDefaultTab(roiSection?.roiTabs, input.profile);

  return {
    sections,
    sectionLayout: themedLayout,
    sectionSurfaces: surfaces,
    products: ordered,
    productOrder,
    featuredProducts,
    productBlurbs,
    roiDefaultTabId,
    atomIdsUsed: [...usedIds],
  };
}