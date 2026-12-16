"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  BuildPageResponse,
  PersonalizedContent,
  VisitorProfile,
} from "@/sanity/types";
import { isPersonalizedRole } from "@/lib/roles";
import { defaultSectionLayout } from "@/lib/section-registry";
import { scrubLegacyBrandJson } from "@/lib/cms-sanitize";
import {
  clearStoredPageState,
  readStoredPageState,
  readStoredProfile,
  writeStoredPageState,
  type StoredPageState,
} from "@/lib/page-storage";
import { stripEmailFromProfile } from "@/lib/profile-storage";

interface PersonalizationContextValue {
  content: PersonalizedContent;
  defaultContent: PersonalizedContent;
  profile: VisitorProfile | null;
  isPersonalized: boolean;
  isBuildingPage: boolean;
  aiNotice: string | null;
  setBuildingPage: (value: boolean) => void;
  applyBuildPage: (response: BuildPageResponse, profile: VisitorProfile) => void;
  syncWizardProfile: (profile: VisitorProfile) => void;
  showGeneralSite: () => void;
  companyToast: string | null;
}

const PersonalizationContext = createContext<PersonalizationContextValue | null>(
  null,
);

export function PersonalizationProvider({
  initialContent,
  children,
}: {
  initialContent: PersonalizedContent;
  children: ReactNode;
}) {
  const [content, setContent] = useState(initialContent);
  const [profile, setProfile] = useState<VisitorProfile | null>(null);
  const [isBuildingPage, setIsBuildingPage] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [companyToast, setCompanyToast] = useState<string | null>(null);

  const showGeneralSite = useCallback(() => {
    setContent(initialContent);
    setProfile(null);
    setAiNotice(null);
    clearStoredPageState();
  }, [initialContent]);

  const syncWizardProfile = useCallback((nextProfile: VisitorProfile) => {
    setProfile(stripEmailFromProfile(nextProfile));
  }, []);

  const applyBuildPage = useCallback(
    (response: BuildPageResponse, nextProfile: VisitorProfile) => {
      setProfile(nextProfile);
      setContent({
        sections: response.sections,
        sectionLayout: response.sectionLayout,
        products: response.products,
        productOrder: response.productOrder,
        featuredProducts: response.featuredProducts,
        productBlurbs: response.productBlurbs,
        roiDefaultTabId: response.roiDefaultTabId,
        greeting: response.greeting,
        sectionSurfaces: response.sectionSurfaces,
        companyInsight: response.companyInsight ?? null,
        companyResearch: response.companyResearch ?? null,
      });
      setAiNotice(
        response.aiError
          ? (response.error ?? "Could not refresh content. Showing the default view.")
          : null,
      );

      const pageState: StoredPageState = scrubLegacyBrandJson({
        sections: response.sections,
        sectionLayout: response.sectionLayout,
        products: response.products,
        productOrder: response.productOrder,
        featuredProducts: response.featuredProducts,
        productBlurbs: response.productBlurbs,
        roiDefaultTabId: response.roiDefaultTabId,
        greeting: response.greeting,
        sectionSurfaces: response.sectionSurfaces,
        companyInsight: response.companyInsight ?? null,
        companyResearch: response.companyResearch ?? null,
      });
      writeStoredPageState(pageState, stripEmailFromProfile(nextProfile));
      const co = nextProfile.company?.trim();
      if (co) {
        setCompanyToast(`Updated for ${co}`);
        setTimeout(() => setCompanyToast(null), 4000);
      }
    },
    [],
  );

  useEffect(() => {
    const storedProfile = readStoredProfile();
    const storedPage = readStoredPageState();

    if (storedProfile) {
      setProfile(storedProfile);
    }
    if (storedPage) {
      setContent((prev) => {
        const order =
          storedPage.productOrder ??
          storedPage.products?.map((p) => p._id) ??
          prev.productOrder;
        return {
          ...prev,
          ...storedPage,
          productOrder: order,
          featuredProducts:
            storedPage.featuredProducts?.length === 2
              ? storedPage.featuredProducts
              : order.slice(0, 2),
          productBlurbs: storedPage.productBlurbs ?? prev.productBlurbs ?? {},
          sectionLayout:
            storedPage.sectionLayout ??
            defaultSectionLayout(storedPage.sections ?? prev.sections),
        };
      });
    }
    setHydrated(true);
  }, []);

  const value = useMemo(
    () => ({
      content,
      defaultContent: initialContent,
      profile,
      isPersonalized:
        hydrated && profile !== null && isPersonalizedRole(profile.role),
      isBuildingPage,
      aiNotice,
      setBuildingPage: setIsBuildingPage,
      applyBuildPage,
      syncWizardProfile,
      showGeneralSite,
      companyToast,
    }),
    [
      content,
      initialContent,
      profile,
      hydrated,
      isBuildingPage,
      aiNotice,
      applyBuildPage,
      syncWizardProfile,
      showGeneralSite,
      companyToast,
    ],
  );

  return (
    <PersonalizationContext.Provider value={value}>
      {children}
    </PersonalizationContext.Provider>
  );
}

export function usePersonalization() {
  const ctx = useContext(PersonalizationContext);
  if (!ctx) {
    throw new Error("usePersonalization must be used within PersonalizationProvider");
  }
  return ctx;
}