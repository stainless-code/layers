/**
 * The code of the examples stands in the pages as text, so that readers, search engines
 * and agents see it. It comes from the files that the tests run: between the comments
 * `example: confirm-dialog/react` and `end` in a page, `bun run docs:examples` writes
 * every file of that folder. check-content.ts fails when a page has something else.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const app = join(import.meta.dirname, "..");
const examples = join(app, "../examples");
const MARK =
  /(\{\/\* example: ([\w./-]+) \*\/\}\n)[\s\S]*?(\{\/\* end \*\/\})/gu;

const languageOf = (file: string): string => file.split(".").at(-1) ?? "text";

/** A folder has its files in the order in which a reader needs them. */
function filesOf(path: string): string[] {
  const folder = join(examples, path);
  const { files } = JSON.parse(
    readFileSync(join(folder, "example.json"), "utf8"),
  ) as { files: string[] };
  const there = readdirSync(folder).filter((name) => name !== "example.json");
  const forgotten = there.filter(
    (name) => !files.includes(name) && !name.startsWith("main."),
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

export const withExamples = (page: string): string =>
  page.replaceAll(
    MARK,
    (_, open: string, path: string, close: string) =>
      `${open}\n${filesOf(path)
        .map((file) => fence(path, file))
        .join("\n\n")}\n\n${close}`,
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
