import assert from "node:assert/strict";
import {
  dedupeNewsHitsByUrl,
  scoreProductsForSignal,
} from "../src/lib/product-recommendation";
import type { ProductDocument } from "../src/sanity/types";

const products = [
  { _id: "1", _type: "product", name: "cIV", code: "cIV", shortValue: "Validation" },
  { _id: "2", _type: "product", name: "cEMS", code: "cEMS", shortValue: "EMS" },
  { _id: "3", _type: "product", name: "cTM", code: "cTM", shortValue: "TM" },
  { _id: "4", _type: "product", name: "cIGA", code: "cIGA", shortValue: "IGA" },
  { _id: "5", _type: "product", name: "cRPA", code: "cRPA", shortValue: "RPA" },
  { _id: "6", _type: "product", name: "cPdM", code: "cPdM", shortValue: "PdM" },
] as ProductDocument[];

const duped = dedupeNewsHitsByUrl([
  {
    title: "Pfizer expansion A",
    url: "https://news.example.com/story?utm=1",
    content: "manufacturing",
    publishedDate: "",
    source: "",
  },
  {
    title: "Pfizer expansion B",
    url: "https://news.example.com/story",
    content: "manufacturing",
    publishedDate: "",
    source: "",
  },
]);
assert.equal(duped.length, 1);

const qa = scoreProductsForSignal("expansion", products, { role: "quality", interests: [] });
const eng = scoreProductsForSignal("expansion", products, {
  role: "manufacturing",
  interests: [],
});
assert.ok(qa[0]?.product.code === "cIV" || qa[0]?.product.code === "cIGA");
assert.ok(eng.some((p) => p.product.code === "cTM" || p.product.code === "cEMS"));

console.log("product-recommendation-smoke: ok");