/**
 * Finishes the addresses of the built site: the sitemap names the home page with the
 * slash that the server adds.
 *
 * It also corrects what the pages say to search engines. For Blume, a site is all of its
 * domain, so each page named stainless-code.com "Layers". The domain has one name, and
 * that is the one of the main site.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const HOME = "https://stainless-code.com/layers";
const dist = join(import.meta.dirname, "../dist");

function replaceOnce(file: string, search: string, replacement: string): void {
  const path = join(dist, file);
  const parts = readFileSync(path, "utf8").split(search);
  if (parts.length !== 2) {
    throw new Error(
      `write-addresses: expected "${search}" once in dist/${file}, found it ${parts.length - 1} times`,
    );
  }
  writeFileSync(path, parts.join(replacement));
}

replaceOnce("sitemap.xml", `<loc>${HOME}</loc>`, `<loc>${HOME}/</loc>`);

const JSON_LD =
  /(<script[^>]*type="application\/ld\+json"[^>]*>)(.*?)(<\/script>)/gs;
const COMPANY = "https://stainless-code.com";

interface Node {
  "@id"?: string;
  "@type": string;
  name?: string;
  url?: string;
}

function correct(json: string): string {
  const data = JSON.parse(json) as { "@graph"?: Node[] };
  // The questions of the help page are a block of their own.
  if (!data["@graph"]) return json;
  for (const node of data["@graph"]) {
    if (node["@type"] === "WebSite") {
      node.name = "Stainless Code";
      node.url = COMPANY;
      continue;
    }
    if (node.url === HOME) node.url = `${HOME}/`;
    if (node["@type"] === "SoftwareApplication")
      node["@id"] = `${HOME}#software`;
  }
  return JSON.stringify(data).replaceAll("<", "\\u003c");
}

let corrected = 0;
for (const file of new Bun.Glob("**/*.html").scanSync(dist)) {
  const path = join(dist, file);
  const before = readFileSync(path, "utf8");
  const after = before
    .replace(JSON_LD, (_, open, json, close) => open + correct(json) + close)
    // "What is Layers? … - Layers": once is enough.
    .replace(/(<title>[^<]*Layers[^<]*) - Layers(?=<\/title>)/, "$1");
  if (after === before) continue;
  writeFileSync(path, after);
  corrected += 1;
}
if (corrected === 0) throw new Error("write-addresses: no page has JSON-LD");
console.log(`write-addresses: ${corrected} pages corrected`);
