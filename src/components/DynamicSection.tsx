"use client";

import { motion } from "framer-motion";
import { usePersonalization } from "@/context/PersonalizationContext";
import { getRoleLabel, isPersonalizedRole } from "@/lib/roles";
import { BlockRenderer } from "@/components/sections";
import { defaultSectionLayout } from "@/lib/section-registry";
import type { SectionKind } from "@/sanity/types";
import { Container } from "@/components/ui/Container";
import { PersonalizationBar } from "@/components/PersonalizationBar";
import { cn } from "@/lib/cn";
import {
  enhanceHeroGreeting,
  heroSupportingBullets,
  heroVisitorGreeting,
} from "@/lib/hero-content";

const stagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.04, delayChildren: 0.02 },
  },
};

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] as const },
  },
};

export function DynamicSection({
  offices,
}: {
  offices: { name?: string; address?: string; phone?: string }[];
}) {
  const {
    content,
    defaultContent,
    isBuildingPage,
    aiNotice,
    profile,
    isPersonalized,
    companyToast,
  } = usePersonalization();

  const layout =
    content.sectionLayout?.length > 0
      ? content.sectionLayout
      : defaultSectionLayout(content.sections);

  const sectionById = new Map(content.sections.map((s) => [s._id, s]));
  const sectionByKind = new Map(content.sections.map((s) => [s.kind, s]));
  const defaultContact = defaultContent.sections.find((s) => s.kind === "contact");

  return (
    <>
      <PersonalizationBar />
      {companyToast ? (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full border border-ink-200 bg-surface px-4 py-2 text-body-sm shadow-[var(--shadow-2)]"
        >
          {companyToast}
        </div>
      ) : null}
      {isBuildingPage && (
        <div
          className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-blue-100"
          role="progressbar"
          aria-label="Updating page"
        >
          <motion.div
            className="xlm-page-busy-bar h-full w-1/3 bg-primary"
            initial={{ x: "-100%" }}
            animate={{ x: "400%" }}
            transition={{
              duration: 1.1,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        </div>
      )}

      <div
        className={cn("relative", isBuildingPage && "pointer-events-none")}
        aria-busy={isBuildingPage}
      >
        <motion.div
          key={`${layout.map((l) => `${l.id}-${l.variant}`).join("-")}-${content.roiDefaultTabId}`}
          variants={stagger}
          initial={false}
          animate="show"
          className={cn("flex flex-col", isBuildingPage && "opacity-[0.92]")}
        >
          {aiNotice && (
            <div
              role="status"
              className="border-b border-warning-bg bg-warning-bg px-4 py-2 text-body text-warning"
            >
              <Container className="py-0">{aiNotice}</Container>
            </div>
          )}

          {layout.map((item, index) => {
            const section =
              item.kind === "contact"
                ? (defaultContact ??
                  sectionById.get(item.id) ??
                  sectionByKind.get("contact"))
                : (sectionById.get(item.id) ?? sectionByKind.get(item.kind));
            if (!section) return null;

            const surfaceKey = `${item.kind}-${index}`;
            const surface = content.sectionSurfaces?.[surfaceKey] ?? "light";
            const isHero = item.kind === "hero";
            const surfaceClass = isHero
              ? "border-b border-ink-200 bg-transparent"
              : surface === "tint"
                ? "border-b border-ink-200 bg-blue-50"
                : "border-b border-ink-200 bg-surface";

            return (
              <motion.div
                key={`${item.kind}-${item.variant}-${section._id}-${index}`}
                variants={fadeUp}
                initial={false}
                className={surfaceClass}
              >
                <BlockRenderer
                  kind={item.kind as SectionKind}
                  variant={item.variant}
                  data={{
                    section,
                    products: item.kind === "products" ? content.products : undefined,
                    featuredProductIds:
                      item.kind === "products" ? content.featuredProducts : undefined,
                    productBlurbs:
                      item.kind === "products" ? content.productBlurbs : undefined,
                    roleLabel:
                      item.kind === "products" && isPersonalized && isPersonalizedRole(profile?.role)
                        ? getRoleLabel(profile.role)
                        : undefined,
                    roiDefaultTabId: content.roiDefaultTabId,
                    offices: item.kind === "contact" ? offices : undefined,
                    greeting:
                      item.kind === "hero" && content.greeting
                        ? enhanceHeroGreeting(
                            content.greeting,
                            profile,
                            content.companyResearch,
                          )
                        : null,
                    visitorGreeting:
                      item.kind === "hero" ? heroVisitorGreeting(profile) : null,
                    heroBullets:
                      item.kind === "hero"
                        ? heroSupportingBullets(
                            profile,
                            (section as { bullets?: string[] }).bullets,
                          )
                        : undefined,
                    ...(item.kind === "hero"
                      ? (() => {
                          const featuredId =
                            content.featuredProducts?.[0] ??
                            content.featuredProducts?.[1];
                          const p = featuredId
                            ? content.products.find((x) => x._id === featuredId)
                            : undefined;
                          return p
                            ? {
                                heroSecondaryLabel: `Explore ${p.code ?? p.name}`,
                                heroSecondaryHref: `#${p._id}`,
                              }
                            : {
                                heroSecondaryLabel: null,
                                heroSecondaryHref: null,
                              };
                        })()
                      : {}),
                    companyResearch: content.companyResearch,
                    surface,
                  }}
                />
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </>
  );
}