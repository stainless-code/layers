/**
 * An example can be written for several frameworks, and an agent needs one. For every page
 * with programs under the names in `product.frameworks`, this writes one more Markdown file
 * for each: `examples/confirm-dialog/vue.md` has the same texts, and the code for Vue only.
 * The file with all of them names these at the top.
 *
 * The comments that tell a script where to write say nothing to a reader. They are in
 * `product.marks`, and go from every Markdown file.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { sidebar } from "../navigation";
import { product } from "../product";

const HOME = product.site + product.base;
const NAMES: readonly string[] = product.frameworks;

const dist = join(import.meta.dirname, "../dist");

/** The lines of a page, each with the framework whose heading it stands under. */
function linesOf(page: string): { line: string; of?: string }[] {
  let of: string | undefined;
  let isCode = false;
  return page.split("\n").map((line) => {
    if (/^ {0,3}```/u.test(line)) isCode = !isCode;
    const [, marks = "", title = ""] =
      (!isCode && /^(#{1,3}) (.+)$/u.exec(line)) || [];
    if (marks)
      of = marks.length === 3 && NAMES.includes(title) ? title : undefined;
    return { line, of };
  });
}

const MARKS = new RegExp(
  `\\{/\\* (?:(?:${product.marks.join("|")}): [^*]+|end) \\*/\\}\\n+`,
  "gu",
);

/** The text of a file. Where it has marks, they are taken out of the file, too. */
function withoutMarks(path: string): string {
  const before = readFileSync(path, "utf8");
  const after = before.replaceAll(MARKS, "");
  if (after !== before) writeFileSync(path, after);
  return after;
}

/**
 * One file with every page, for a model with a lot of room. In the order of the sidebar,
 * and without the pages that a script writes: they are longer than all the others.
 */
function sortFullText(): number {
  const path = join(dist, "llms-full.txt");
  const [head = "", ...pages] = withoutMarks(path).split(
    /\n(?=# [^\n]+\nSource: )/u,
  );
  const order: string[] = sidebar.flatMap(({ items }) => items);
  const placeOf = (route: string): number =>
    order.includes(route) ? order.indexOf(route) : order.length;
  const kept = pages
    .map((page) => {
      const [, address = ""] = /\nSource: (\S+)/u.exec(page) ?? [];
      return {
        route: address.slice(HOME.length),
        text: page.replace(/\n---\s*$/u, "").trimEnd(),
      };
    })
    .filter(
      ({ route }) =>
        !product.generated.some((start) => route.startsWith(start)),
    )
    .toSorted((a, b) => placeOf(a.route) - placeOf(b.route));
  writeFileSync(
    path,
    `${head.trimEnd()}\n\n${kept.map(({ text }) => text).join("\n\n---\n\n")}\n`,
  );
  return kept.length;
}

const inFullText = sortFullText();
let written = 0;
for (const file of new Bun.Glob("**/*.{md,mdx}").scanSync(dist)) {
  const path = join(dist, file);
  const page = withoutMarks(path);
  if (file.endsWith(".mdx")) continue;
  const lines = linesOf(page);
  const names = NAMES.filter((name) => lines.some(({ of }) => of === name));
  if (names.length < 2) continue;
  const folder = path.replace(/\.md$/u, "");
  mkdirSync(folder, { recursive: true });
  for (const name of names) {
    const own = lines.filter(({ of }) => of === undefined || of === name);
    writeFileSync(
      join(folder, `${name.toLowerCase()}.md`),
      own.map(({ line }) => line).join("\n"),
    );
    written += 1;
  }
  const links = names.map(
    (name) =>
      `[${name}](${HOME}/${file.replace(/\.md$/u, "")}/${name.toLowerCase()}.md)`,
  );
  const [head = "", ...body] = page.split(/(?<=^---\n[\s\S]*?\n---\n)/u);
  writeFileSync(
    path,
    `${head}\nThis file has the code for ${names.length} frameworks. The same page with one of them: ${links.join(", ")}.\n${body.join("")}`,
  );
}
if (NAMES.length > 0 && written === 0)
  throw new Error("write-agent-pages: found no examples");
console.log(
  `write-agent-pages: ${written} files, ${inFullText} pages in llms-full.txt`,
);
