/**
 * One-time ingest: fetch CONTENT_SOURCE_URLS and write data/library.json
 * Run: npm run ingest
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";

/** Load Test_Website/.env.local when running outside Next.js */
function loadEnvLocal(): void {
  const path = join(process.cwd(), ".env.local");
  if (!existsSync(path)) return;

  const content = readFileSync(path, "utf8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

type IngestChunk = {
  id: string;
  url: string;
  title: string;
  text: string;
  type: string;
};

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function titleFromHtml(html: string, url: string): string {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match?.[1]?.trim() || url;
}

function chunkText(text: string, maxLen = 900): string[] {
  const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
  const chunks: string[] = [];
  let buf = "";
  for (const s of sentences) {
    if ((buf + " " + s).length > maxLen && buf) {
      chunks.push(buf.trim());
      buf = s;
    } else {
      buf = buf ? `${buf} ${s}` : s;
    }
  }
  if (buf) chunks.push(buf.trim());
  return chunks;
}

async function fetchPage(url: string): Promise<IngestChunk[]> {
  const res = await fetch(url, {
    headers: { "user-agent": "xLM-personalization-ingest/1.0" },
  });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  const html = await res.text();
  const text = stripHtml(html);
  const title = titleFromHtml(html, url);
  const slug = url.replace(/https?:\/\//, "").replace(/[^\w]+/g, "-");
  return chunkText(text).map((chunk, i) => ({
    id: `${slug}-${i + 1}`,
    url,
    title,
    text: chunk,
    type: "page",
  }));
}

async function main() {
  loadEnvLocal();

  const urls = (process.env.CONTENT_SOURCE_URLS ?? "")
    .split(",")
    .map((u) => u.trim())
    .filter(Boolean);

  if (!urls.length) {
    console.error(
      "Set CONTENT_SOURCE_URLS in .env.local (comma-separated URLs), then run: npm run ingest",
    );
    process.exit(1);
  }

  const chunks: IngestChunk[] = [];
  for (const url of urls) {
    console.log("Fetching", url);
    chunks.push(...(await fetchPage(url)));
  }

  const outDir = join(process.cwd(), "data");
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "library.json");
  writeFileSync(outPath, JSON.stringify({ chunks }, null, 2), "utf8");
  console.log(`Wrote ${chunks.length} chunks to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});