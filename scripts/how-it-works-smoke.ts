import assert from "node:assert/strict";
import { MOCK_PRODUCTS, MOCK_SECTIONS } from "../src/lib/mock-content";
import { resolvePersonalizedPage } from "../src/lib/resolve-page";
import { synthesizeHowItWorks } from "../src/lib/how-it-works";

const products = MOCK_PRODUCTS.length > 3 ? MOCK_PRODUCTS : MOCK_PRODUCTS;
const catalog = MOCK_SECTIONS;

const complianceVisitor = {
  role: "it" as const,
  interests: ["compliance"],
  industry: "pharma",
  company: "Roche",
};

const resolved = resolvePersonalizedPage(catalog, products, complianceVisitor);
const how = resolved.sections.find((s) => s.kind === "howItWorks");
assert.ok(how, "howItWorks section present");
assert.ok(
  how!.steps?.[0]?.title !== "Discover" || how!.steps?.[1]?.title !== "Automate",
  "steps should not be the generic default trio for compliance visitor",
);
assert.match(how!.steps?.[1]?.description ?? "", /cIV|cIGA|Implement/i);

const monitoring = synthesizeHowItWorks(
  { role: "lab_qc", interests: ["monitoring"] },
  products,
  [],
);
assert.equal(monitoring.steps[0]?.title, "Connect");

console.log("how-it-works-smoke: ok", {
  heading: how!.heading,
  steps: how!.steps?.map((s) => s.title),
});