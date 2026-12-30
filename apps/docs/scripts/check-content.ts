/**
 * Checks the texts in `content/`: titles and descriptions, the navigation, wording, and
 * that the code of the examples is the code that was tested. Links and addresses are
 * checked on the built site, in check-addresses.ts. The READMEs and skills of the packages
 * have to say the same as the pages, in the same kind of words.
 *
 * With `--release`, a page that isn't written yet is a problem and not a note.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { FAQS } from "../components/seo/faqs";
import { header, sidebar } from "../navigation";
import { product } from "../product";
import { withExamples } from "./examples";
import { packageTexts, readPackageText, withPageTexts } from "./package-texts";

const TITLE_LENGTH = { min: 5, max: 65 };
const DESCRIPTION_LENGTH = { min: 80, max: 160 };
const SENTENCE_WORDS = 35;
const PARAGRAPH_WORDS = 90;
const STUB = "{/* stub */}";

/** Words that promise too much, or that only this project uses. */
const WORDS =
  /\b(?:seamless\w*|powerful|blazing\w*|effortless\w*|robust|leverag\w+|simply|bag-form|doorbell|posture)\b/giu;
/** The product does things. No group of people stands behind the words. */
const SPEAKERS = /\b(?:we|us|our|ours)\b/giu;
const FENCE = /^( {0,3})(`{3,})([^\n]*)\n([\s\S]*?)^\1\2[ \t]*$/gmu;

const release = process.argv.includes("--release");
const app = join(import.meta.dirname, "..");
const problems: string[] = [];
const notes: string[] = [];

const filesIn = (folder: string, ending: RegExp): string[] =>
  readdirSync(join(app, folder), { recursive: true, encoding: "utf8" })
    .filter((file) => ending.test(file))
    .map((file) => `${folder}/${file}`);

const wordsIn = (text: string): number =>
  text.split(/\s+/u).filter((word) => /\w/u.test(word)).length;

const startOf = (text: string): string =>
  `"${text.replaceAll(/\s+/gu, " ").trim().slice(0, 50)}…"`;

/** What a reader sees as sentences: no code, link targets, components or directives. */
const proseOf = (body: string): string =>
  body
    .replaceAll(FENCE, "")
    .replaceAll(/^import .*$/gmu, "")
    .replaceAll(/^:::.*$/gmu, "")
    .replaceAll(/\{\/\*[\s\S]*?\*\/\}/gu, "")
    .replaceAll(/`[^`\n]*`/gu, "code")
    .replaceAll(/\]\([^)]*\)/gu, "]")
    .replaceAll(/<\/?[A-Za-z][^>]*>/gu, "");

function wordProblems(text: string): string[] {
  const found = (pattern: RegExp, why: string): string[] => {
    const words = new Set(
      [...text.matchAll(pattern)].map(([word]) => word.toLowerCase()),
    );
    return words.size > 0 ? [`${why}: ${[...words].join(", ")}`] : [];
  };
  return [
    ...found(/[—–]/gu, "long dashes"),
    ...found(/→/gu, "arrows"),
    ...found(WORDS, "words to replace"),
    ...found(SPEAKERS, "someone speaks for a group"),
    ...found(product.notChosen, "names an object that isn't chosen"),
  ];
}

function lengthProblems(prose: string): string[] {
  const blocks = prose
    .split(/\n\s*\n|\n(?=\s*(?:[-*]|\d+\.) )/u)
    .filter((block) => !/^\s*(?:\||#)/u.test(block));
  return blocks.flatMap((block) => [
    ...(wordsIn(block) > PARAGRAPH_WORDS
      ? [`a paragraph of ${wordsIn(block)} words: ${startOf(block)}`]
      : []),
    ...block
      .split(/(?<=[.!?:]["*)]*)\s+/u)
      .filter((sentence) => wordsIn(sentence) > SENTENCE_WORDS)
      .map(
        (sentence) =>
          `a sentence of ${wordsIn(sentence)} words: ${startOf(sentence)}`,
      ),
  ]);
}

interface Head {
  title?: string;
  description?: string;
  seo?: { title?: string };
  related?: string[];
}

function headProblems(head: Head): string[] {
  const { title = "", description = "", seo } = head;
  const between = (
    name: string,
    text: string,
    { min, max }: { min: number; max: number },
  ): string[] =>
    text.length < min || text.length > max
      ? [`${name} has ${text.length} characters, not ${min} to ${max}: ${text}`]
      : [];
  return [
    ...between("the title", seo?.title ?? title, TITLE_LENGTH),
    ...between("the description", description, DESCRIPTION_LENGTH),
  ];
}

/** Without the row of names, Blume shows its own small list. */
const pickerProblems = (body: string): string[] =>
  body.replaceAll(FENCE, "").includes("<View ") &&
  !body.includes("<Frameworks />")
    ? [`has code for several ${product.view.many} and no <Frameworks />`]
    : [];

/** An agent sees the page as text: code behind a component isn't there. */
function codeProblems(body: string): string[] {
  const fences = [...body.matchAll(FENCE)];
  return [
    ...(/<CodeBlock\b|\?raw\b/u.test(body)
      ? ["loads code from a file, which agents don't see"]
      : []),
    ...fences
      .filter(([, , , , code = ""]) => code.trim() === "")
      .map(() => "an empty code block"),
    ...fences
      .filter(([, , , language = ""]) => language.trim() === "")
      .map(
        ([, , , , code = ""]) => `code without a language: ${startOf(code)}`,
      ),
  ];
}

/** A script writes these pages. They can be linked, and their words come from the source. */
const isGenerated = (route: string): boolean =>
  product.generated.some((start) => route.startsWith(start));

const pages = new Map<string, Head>();
for (const file of filesIn("content", /\.mdx$/u)) {
  const route = file
    .replace(/^content/u, "")
    .replace(/(?:\/index)?\.mdx$/u, "");
  const generated = isGenerated(route);
  const source = readFileSync(join(app, file), "utf8");
  const [, yaml = "", body = ""] =
    /^---\n([\s\S]*?)\n---\n([\s\S]*)$/u.exec(source) ?? [];
  const head = Bun.YAML.parse(yaml) as Head;
  pages.set(route, head);
  if (generated) continue;
  if (body.includes(STUB)) notes.push(`${route} isn't written yet`);
  const prose = proseOf(body);
  const words = [head.title, head.seo?.title, head.description, prose].join(
    "\n",
  );
  const same = withExamples(source) === source;
  for (const problem of [
    ...headProblems(head),
    ...wordProblems(words),
    ...lengthProblems(prose),
    ...codeProblems(body),
    ...pickerProblems(body),
    ...(same ? [] : ["has other code than its examples: run docs:examples"]),
  ]) {
    problems.push(`${route}: ${problem}`);
  }
}

for (const file of packageTexts()) {
  const source = readPackageText(file);
  const prose = proseOf(source.replaceAll(/<!--[\s\S]*?-->/gu, ""));
  for (const problem of [
    ...wordProblems(prose),
    ...lengthProblems(prose),
    ...(withPageTexts(source, file) === source
      ? []
      : ["says something else than the pages: run docs:examples"]),
  ]) {
    problems.push(`${file}: ${problem}`);
  }
}

const listed = sidebar.flatMap(({ items }) => items);
const inHeader = header.map(({ path }) => path).filter((path) => path !== "/");
const OUTSIDE = new Set([...inHeader, "/brand"]);
/** A page of `content/`, or one that is made elsewhere, such as the changelog. */
const isPage = (route: string): boolean =>
  pages.has(route) || OUTSIDE.has(route);
for (const route of listed) {
  if (!pages.has(route)) problems.push(`navigation: ${route} has no page`);
  if (listed.indexOf(route) !== listed.lastIndexOf(route)) {
    problems.push(`navigation: ${route} is there twice`);
  }
}
for (const [route, { related = [] }] of pages) {
  if (isGenerated(route)) continue;
  const isUnderHeader = inHeader.some((path) => route.startsWith(`${path}/`));
  if (!listed.includes(route) && !OUTSIDE.has(route) && !isUnderHeader) {
    problems.push(`${route} isn't in navigation.ts`);
  }
  if (related.length % 2 === 1) {
    problems.push(`${route}: an odd number of related pages leaves a hole`);
  }
  for (const target of related) {
    if (!isPage(target)) problems.push(`${route}: no page ${target}`);
  }
}

// The questions of the help page stand outside of `content/`.
for (const { question, answer } of FAQS) {
  for (const problem of [
    ...wordProblems(`${question}\n${answer}`),
    ...lengthProblems(proseOf(answer)),
  ]) {
    problems.push(`question "${question}": ${problem}`);
  }
  for (const [, target = ""] of answer.matchAll(/\]\((\/[^)#]*)/gu)) {
    if (!isPage(target)) problems.push(`"${question}": no page ${target}`);
  }
}

for (const field of ["title", "description"] as const) {
  const seen = new Map<string, string>();
  for (const [route, head] of pages) {
    if (isGenerated(route)) continue;
    const text =
      field === "title" ? (head.seo?.title ?? head.title) : head.description;
    const before = seen.get(text ?? "");
    if (before) problems.push(`${route}: same ${field} as ${before}`);
    seen.set(text ?? "", route);
  }
}

// Whatever stands for the product on the home page can change without a word elsewhere.
const SIGNATURE = "pages/_signature/";
for (const file of [
  ...filesIn("pages", /\.(?:astro|ts|tsx)$/u),
  ...filesIn("components", /\.(?:astro|ts|tsx)$/u),
]) {
  if (file.startsWith(SIGNATURE)) continue;
  const source = readFileSync(join(app, file), "utf8");
  for (const [, inside] of source.matchAll(/_signature\/([^"'`\s]+)["']/gu)) {
    if (inside?.includes("/")) {
      problems.push(`${file} imports _signature/${inside}, which may change`);
    }
  }
  for (const problem of wordProblems(source)) {
    if (problem.startsWith("names an object")) {
      problems.push(`${file}: ${problem}`);
    }
  }
}

if (release) problems.push(...notes);
else if (notes.length > 0) {
  console.log(`check-content: still to do, ${notes.length} pages`);
}
if (problems.length > 0) {
  console.error(problems.map((line) => `check-content: ${line}`).join("\n"));
  process.exit(1);
}
console.log(`check-content: ${pages.size} pages, ${listed.length} in the list`);
