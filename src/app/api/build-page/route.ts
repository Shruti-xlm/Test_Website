import { NextResponse } from "next/server";
import { client } from "@/sanity/client";
import { ALL_PRODUCTS_QUERY, ALL_SECTIONS_QUERY, SITE_SETTINGS_QUERY } from "@/sanity/queries";
import type { SiteSettings } from "@/sanity/types";
import type {
  CompanyResearchResult,
  ProductDocument,
  SectionDocument,
  VisitorProfile,
} from "@/sanity/types";
import { buildPageWithAi } from "@/lib/build-page-ai";
import { fallbackCompose } from "@/lib/page-composer";
import { withMockFallback } from "@/lib/mock-content";
import { buildPersonalizationSnapshot } from "@/lib/sync-personalization";
import { isPersonalizationEnabled } from "@/lib/research-flags";
import { stripEmailFromProfile } from "@/lib/profile-storage";
import { resolveProductOrder } from "@/lib/role-products";
import { mergeProfileProductBlurbs } from "@/lib/profile-product-copy";
import { persistPersonalizedPageToSupabase } from "@/lib/supabase-visitors";
import { readVisitorTokenFromRequest } from "@/lib/visitor-token";

type BuildBody = {
  profile: VisitorProfile;
  companyResearch?: CompanyResearchResult | null;
};

function schedulePersonalizedPageSave(
  request: Request,
  input: {
    email?: string;
    profile: VisitorProfile;
    companyResearch: CompanyResearchResult | null;
    featuredProducts: string[];
    sections: unknown;
  },
) {
  void persistPersonalizedPageToSupabase({
    visitorToken: readVisitorTokenFromRequest(request),
    email: input.email,
    profile: stripEmailFromProfile(input.profile),
    companyResearch: input.companyResearch,
    featuredProducts: input.featuredProducts,
    sections: input.sections,
  });
}

export async function POST(request: Request) {
  let body: BuildBody;

  try {
    body = (await request.json()) as BuildBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const leadEmail =
    typeof body.profile?.email === "string" ? body.profile.email.trim() : undefined;
  const profile = stripEmailFromProfile(body.profile ?? {});
  const incomingResearch = body.companyResearch ?? null;

  try {
    const [sections, products, settings] = await Promise.all([
      client.fetch<SectionDocument[]>(ALL_SECTIONS_QUERY),
      client.fetch<ProductDocument[]>(ALL_PRODUCTS_QUERY),
      client.fetch<SiteSettings | null>(SITE_SETTINGS_QUERY).catch(() => null),
    ]);

    const data = withMockFallback(settings, sections ?? [], products ?? [], []);
    const roleBaseOrder = resolveProductOrder(profile, data.products);

    const snapshot = buildPersonalizationSnapshot(
      profile,
      incomingResearch,
      data.products,
      roleBaseOrder,
    );

    const companyResearch = snapshot.companyResearch;
    const enrichedProfile = snapshot.enrichedProfile;

    const applySnapshot = <T extends { productOrder: string[]; featuredProducts: string[] }>(
      draft: T,
    ): T => ({
      ...draft,
      productOrder: snapshot.productOrder,
      featuredProducts: snapshot.featuredProducts,
    });

    if (!isPersonalizationEnabled()) {
      const fallback = fallbackCompose(
        enrichedProfile,
        data.sections,
        data.products,
        "Personalization disabled",
      );
      const draft = applySnapshot({ ...fallback, companyInsight: null });
      schedulePersonalizedPageSave(request, {
        email: leadEmail,
        profile: body.profile ?? {},
        companyResearch,
        featuredProducts: draft.featuredProducts ?? [],
        sections: draft.sections,
      });
      return NextResponse.json({
        ...draft,
        companyResearch,
        aiError: true,
        error: "Personalization disabled — showing role-based layout.",
      });
    }

    const result = await buildPageWithAi(
      enrichedProfile,
      data.sections,
      data.products,
      {
        settings: data.settings,
        companyResearch,
        skipCache: Boolean(companyResearch?.companyFound),
      },
    );

    const merged = applySnapshot({
      ...result,
      productOrder: snapshot.productOrder.length ? snapshot.productOrder : result.productOrder,
      featuredProducts: snapshot.featuredProducts.length
        ? snapshot.featuredProducts
        : result.featuredProducts,
    });
    merged.productBlurbs = mergeProfileProductBlurbs(
      merged.productBlurbs ?? {},
      data.products,
      enrichedProfile,
      merged.featuredProducts,
    );

    schedulePersonalizedPageSave(request, {
      email: leadEmail,
      profile: body.profile ?? {},
      companyResearch,
      featuredProducts: merged.featuredProducts ?? [],
      sections: merged.sections,
    });

    return NextResponse.json({
      ...merged,
      companyResearch,
      plan: result.plan
        ? {
            sections: result.plan.sections,
            productOrder: merged.productOrder,
            featuredProducts: merged.featuredProducts,
            productBlurbs: result.plan.productBlurbs,
            greeting: result.plan.greeting,
          }
        : undefined,
    });
  } catch (error) {
    console.error("build-page failed", error);
    try {
      const [sections, products] = await Promise.all([
        client.fetch<SectionDocument[]>(ALL_SECTIONS_QUERY),
        client.fetch<ProductDocument[]>(ALL_PRODUCTS_QUERY),
      ]);
      const data = withMockFallback(null, sections ?? [], products ?? [], []);
      const roleBaseOrder = resolveProductOrder(profile, data.products);
      const snapshot = buildPersonalizationSnapshot(
        profile,
        incomingResearch,
        data.products,
        roleBaseOrder,
      );
      const fallback = fallbackCompose(
        snapshot.enrichedProfile,
        data.sections,
        data.products,
        "Unable to build personalized page",
      );
      const draft = {
        ...fallback,
        productOrder: snapshot.productOrder,
        featuredProducts: snapshot.featuredProducts,
        companyInsight: null,
      };
      schedulePersonalizedPageSave(request, {
        email: leadEmail,
        profile: body.profile ?? {},
        companyResearch: snapshot.companyResearch,
        featuredProducts: draft.featuredProducts ?? [],
        sections: draft.sections,
      });
      return NextResponse.json({
        ...draft,
        companyResearch: snapshot.companyResearch,
        aiError: true,
        error: "Unable to build personalized page",
      });
    } catch {
      return NextResponse.json(
        { error: "Unable to build personalized page" },
        { status: 500 },
      );
    }
  }
}