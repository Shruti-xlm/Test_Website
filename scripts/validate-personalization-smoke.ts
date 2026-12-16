import assert from "node:assert/strict";
import {
  assertNoVisitorNewsHeadline,
  sanitizeVisitorCopy,
  validateOpportunityMessage,
  validateProductRecommendations,
} from "../src/lib/validate-personalization-content";
import type { ProductDocument } from "../src/sanity/types";

const products: ProductDocument[] = [
  {
    _id: "p1",
    _type: "product",
    name: "Continuous Intelligent Validation",
    code: "cIV",
    shortValue: "Automated IQ OQ PQ and GxP evidence.",
  } as ProductDocument,
];

assert.match(
  sanitizeVisitorCopy("The company needs our software today."),
  /may explore/i,
);
assert.equal(sanitizeVisitorCopy("short"), "");
assert.match(
  sanitizeVisitorCopy("Explore validation workflows that may support quality operations."),
  /explore/i,
);

const headline = "Novartis announced a $220M manufacturing expansion";
assert.equal(
  assertNoVisitorNewsHeadline(
    "Explore validation workflows for pharmaceutical manufacturing.",
    headline,
  ),
  true,
);
assert.equal(
  assertNoVisitorNewsHeadline(headline, headline),
  false,
);

assert.equal(validateOpportunityMessage("Novartis announced $220M expansion."), "");

const recs = validateProductRecommendations(
  [
    {
      product: "Continuous Intelligent Validation",
      productId: "p1",
      productCode: "cIV",
      productDescription: "Automated IQ OQ PQ",
      why: "Explore automated validation documentation and test case workflows.",
      linkLabel: "Explore cIV",
      href: "#p1",
    },
  ],
  products,
);
assert.equal(recs.length, 1);
assert.equal(recs[0]!.productCode, "cIV");

console.log("validate-personalization-smoke: ok");