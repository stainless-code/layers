/**
 * The READMEs and the agent skills of the packages say what the site says, in the same
 * words and with the same tested code. Between a comment and `<!-- end -->`,
 * `bun run docs:examples` writes:
 *
 * - `<!-- example: confirm-dialog/react -->`: the files of an example
 * - `<!-- page: reference/call#what-it-can-do -->`: what stands under that heading, or
 *   the whole page
 * - `<!-- text: skill-rules -->`: a file of `texts/`, for what has no page
 * - `<!-- questions: 10 -->`: the first ten questions of the help page
 * - `<!-- pages -->`: every example and guide with its address
 *
 * Links lead to the site. In a skill they lead to the Markdown file of the page, and to
 * the one with only this framework where there is one. check-content.ts compares.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

import { FAQS } from "../components/seo/faqs";
import { sidebar } from "../navigation";
import { product } from "../product";
import { withExamples } from "./examples";

const app = join(import.meta.dirname, "..");
const repository = join(app, "../..");
const HOME = product.site + product.base;
/** The pages for everybody import from this package. */
const FIRST = "@stainless-code/react-layers";
const GUIDES = ["/examples/", "/guides/", "/ui", "/concepts/"];
const MARK =
  /(<!-- (example|page|text|questions|pages)(?:: ([^ ]+))? -->\n)[\s\S]*?(<!-- end -->)/gu;

/** In a table of a skill, only the words stay: the list of pages has the addresses. */
const LINK = /\[([^\]]+)\]\(\/[^)]*\)/gu;

/** The files that this script writes into, from the root of the repository. */
export const packageTexts = (): string[] =>
  ["README.md", "packages/*/README.md", "packages/*/skills/**/*.md"].flatMap(
    (pattern) => [...new Bun.Glob(pattern).scanSync(repository)].toSorted(),
  );

export const readPackageText = (file: string): string =>
  readFileSync(join(repository, file), "utf8");

function pageSource(route: string): string {
  const path = join(app, "content", route);
  const file = existsSync(`${path}.mdx`) ? `${path}.mdx` : `${path}/index.mdx`;
  return readFileSync(file, "utf8");
}

const isSkill = (file: string): boolean => file.includes("/skills/");

/** Whose text it is: `React` for a file in `packages/react`. */
const frameworkOf = (file: string): string | undefined =>
  product.frameworks.find((name) =>
    file.startsWith(`packages/${name.toLowerCase()}/`),
  );

function addressOf(link: string, file: string): string {
  if (!isSkill(file)) return HOME + link;
  const [route = ""] = link.split("#");
  if (route.startsWith("/reference/api")) return HOME + link;
  const framework = frameworkOf(file);
  const isOwn =
    framework && pageSource(route).includes(`<View title="${framework}">`);
  return `${HOME}${route}${isOwn ? `/${framework.toLowerCase()}` : ""}.md`;
}

/** The name of the package that a file belongs to, or of the first one. */
const packageOf = (file: string): string => {
  const [folder] = /^packages\/[^/]+/u.exec(file) ?? [];
  if (!folder) return FIRST;
  return JSON.parse(readPackageText(`${folder}/package.json`)).name as string;
};

/**
 * Outside of the site, code has no title: the name of the file stands above it. And
 * where the site imports from the package for React, a skill imports from its own.
 */
const outside = (text: string, file: string): string =>
  text
    .replaceAll(`"${FIRST}"`, `"${packageOf(file)}"`)
    .replaceAll(/\{\/\* [^*]+ \*\/\}\n*/gu, "")
    .replaceAll("```package-install", "```sh")
    .replaceAll(/```(\w+) title="([^"]+)"/gu, "`$2`:\n\n```$1")
    .replaceAll(/^\|.*$/gmu, (row) =>
      isSkill(file) ? row.replaceAll(LINK, "$1") : row,
    )
    .replaceAll(
      /\]\((\/[^)]*)\)/gu,
      (_, link: string) => `](${addressOf(link, file)})`,
    )
    .trim();

const slugOf = (title: string): string =>
  title
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}\s-]/gu, "")
    .replaceAll(/\s/gu, "-");

/** What stands under a heading, up to the next one of the same rank. */
function partOf(body: string, heading: string): string {
  let isCode = false;
  let rank = 0;
  const kept = body.split("\n").filter((line) => {
    if (line.startsWith("```")) isCode = !isCode;
    const [, marks = "", title = ""] =
      (!isCode && /^(#+) (.+)$/u.exec(line)) || [];
    if (!marks) return rank > 0;
    if (slugOf(title) === heading) {
      rank = marks.length;
      return false;
    }
    if (marks.length <= rank) rank = 0;
    return rank > 0;
  });
  return kept.join("\n");
}

function fromPage(address: string, file: string): string {
  const [route = "", heading] = address.split("#");
  const body = pageSource(route).replace(/^---\n[\s\S]*?\n---\n/u, "");
  const part = heading ? partOf(body, heading) : body;
  if (part.trim() === "") throw new Error(`${file}: nothing at ${address}`);
  const component = /^<[A-Z]\w*/mu.exec(
    part.replaceAll(/```[\s\S]*?```/gu, ""),
  );
  if (component) {
    throw new Error(`${file}: ${address} has ${component[0]}, not only text`);
  }
  return outside(part, file);
}

const questions = (count: number, file: string): string =>
  FAQS.slice(0, count)
    .map(({ question, answer }) => `**${question}**\n${answer}`)
    .map((text) => outside(text, file))
    .join("\n\n");

const pageList = (file: string): string =>
  sidebar
    .flatMap(({ items }) => items)
    .filter((route) => GUIDES.some((start) => route.startsWith(start)))
    .map((route) => {
      const [, yaml = ""] = /^---\n([\s\S]*?)\n---\n/u.exec(pageSource(route))!;
      const { title, description } = Bun.YAML.parse(yaml) as {
        title: string;
        description: string;
      };
      return `- [${title}](${addressOf(route, file)}): ${description}`;
    })
    .join("\n");

/** What each kind of comment stands for. */
const TEXTS: Record<string, (value: string, file: string) => string> = {
  example: (value, file) =>
    outside(withExamples(`{/* example: ${value} */}\n{/* end */}`), file),
  page: fromPage,
  text: (value, file) =>
    outside(readFileSync(join(app, "texts", `${value}.md`), "utf8"), file),
  questions: (value, file) => questions(Number(value), file),
  pages: (_, file) => pageList(file),
};

/** As the repository formats it, so that writing and `bun run format` agree. */
function formatted(text: string, file: string): string {
  const { status, stdout, stderr } = spawnSync(
    "bun",
    ["x", "oxfmt", `--stdin-filepath=${file}`],
    { cwd: repository, encoding: "utf8", input: text },
  );
  if (status !== 0) throw new Error(`oxfmt, ${basename(file)}: ${stderr}`);
  return stdout;
}

export function withPageTexts(text: string, file: string): string {
  const after = text.replaceAll(
    MARK,
    (_, open: string, kind: string, value: string, close: string) =>
      `${open}\n${TEXTS[kind]!(value, file)}\n\n${close}`,
  );
  return after === text ? text : formatted(after, file);
}

if (import.meta.main) {
  let changed = 0;
  for (const file of packageTexts()) {
    const before = readPackageText(file);
    const after = withPageTexts(before, file);
    if (after === before) continue;
    writeFileSync(join(repository, file), after);
    changed += 1;
  }
  console.log(`package-texts: ${changed} files written`);
}
