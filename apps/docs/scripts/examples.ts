/**
 * The code of the examples stands in the pages as text, so that readers, search engines
 * and agents see it. It comes from the files that the tests run: between the comments
 * `example: confirm-dialog/react` and `end` in a page, `bun run docs:examples` writes
 * every file of that folder. With the name of a file, it is the part of it between
 * `#region code` and `#endregion`, or the whole file without them. check-content.ts fails when a page has something else.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const app = join(import.meta.dirname, "..");
const examples = join(app, "../examples");
const MARK =
  /(\{\/\* example: ([\w./-]+) \*\/\}\n)[\s\S]*?(\{\/\* end \*\/\})/gu;

const languageOf = (file: string): string => file.split(".").at(-1) ?? "text";

/**
 * A folder has its files in the order in which a reader needs them. The ones that the page
 * shows in another place are named in `elsewhere`.
 */
function filesOf(path: string): string[] {
  const folder = join(examples, path);
  const { files, elsewhere = [] } = JSON.parse(
    readFileSync(join(folder, "example.json"), "utf8"),
  ) as { files: string[]; elsewhere?: string[] };
  const there = readdirSync(folder).filter((name) => name !== "example.json");
  const forgotten = there.filter(
    (name) =>
      ![...files, ...elsewhere].includes(name) && !name.startsWith("main."),
  );
  if (forgotten.length > 0) {
    throw new Error(`apps/examples/${path}: not in example.json: ${forgotten}`);
  }
  return files;
}

const fence = (path: string, file: string): string => {
  const code = readFileSync(join(examples, path, file), "utf8").trim();
  return `\`\`\`${languageOf(file)} title="${file}"\n${code}\n\`\`\``;
};

/** Only the part of a file that a reader needs, without its imports, or all of it. */
function partOf(path: string): string {
  const source = readFileSync(join(examples, path), "utf8");
  const [, code] =
    /\/\/ #region code\n([\s\S]*?)\n\/\/ #endregion/u.exec(source) ?? [];
  if (!code) return fence(dirname(path), basename(path));
  return `\`\`\`${languageOf(path)}\n${code}\n\`\`\``;
}

const codeOf = (path: string): string =>
  /\.\w+$/u.test(path)
    ? partOf(path)
    : filesOf(path)
        .map((file) => fence(path, file))
        .join("\n\n");

export const withExamples = (page: string): string =>
  page.replaceAll(
    MARK,
    (_, open: string, path: string, close: string) =>
      `${open}\n${codeOf(path)}\n\n${close}`,
  );

if (import.meta.main) {
  const content = join(app, "content");
  let changed = 0;
  for (const file of readdirSync(content, {
    recursive: true,
    encoding: "utf8",
  })) {
    if (!file.endsWith(".mdx")) continue;
    const before = readFileSync(join(content, file), "utf8");
    const after = withExamples(before);
    if (after === before) continue;
    writeFileSync(join(content, file), after);
    changed += 1;
  }
  console.log(`examples: ${changed} pages written`);
}
