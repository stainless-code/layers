/**
 * Finishes the addresses of the built site: the sitemap names the home page with the
 * slash that the server adds, and `@base` in the rules for the server becomes the folder.
 *
 * It also corrects what the pages say to search engines. For Blume, a site is all of its
 * domain, so each page gave stainless-code.com the name of the product. The domain has one name, and
 * that is the one of the main site.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { product } from "../product";

const HOME = product.site + product.base;
const TWICE = new RegExp(
  `(<title>[^<]*${product.name}[^<]*) - ${product.name}(?=</title>)`,
  "u",
);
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

const htaccess = join(dist, ".htaccess");
writeFileSync(
  htaccess,
  readFileSync(htaccess, "utf8").replaceAll("@base", product.base),
);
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
    // "What is Layers? … - Layers": the name once is enough.
    .replace(TWICE, "$1");
  if (after === before) continue;
  writeFileSync(path, after);
  corrected += 1;
}
if (corrected === 0) throw new Error("write-addresses: no page has JSON-LD");
console.log(`write-addresses: ${corrected} pages corrected`);
