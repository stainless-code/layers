/**
 * The reference pages and the changelog are written by hand. This reads the source of the
 * packages and fails when a page doesn't name an option, a function or an export that is
 * there, or when a release has no page.
 */
import { existsSync, globSync, readFileSync } from "node:fs";
import { join } from "node:path";

import ts from "typescript";

const packages = join(import.meta.dirname, "../../../packages");
const content = join(import.meta.dirname, "../content/reference");

/** For those who write a package for a framework. Their comments in the source say so. */
const FOR_ADAPTERS =
  /^(?:release|owns|subscribe|getServerSnapshot|_\w+|rootProps)$/u;

const members = new Map<string, Set<string>>();
for (const file of globSync(join(packages, "{core,react}/src/*.{ts,tsx}"))) {
  if (/\.test/u.test(file)) continue;
  const source = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  source.forEachChild((node) => {
    if (!ts.isInterfaceDeclaration(node) && !ts.isClassDeclaration(node)) {
      return;
    }
    const names = members.get(node.name?.text ?? "") ?? new Set<string>();
    for (const member of node.members) {
      const isInternal = ts
        .getJSDocTags(member)
        .some(({ tagName }) => tagName.text === "internal");
      if (isInternal || !member.name || ts.isPrivateIdentifier(member.name)) {
        continue;
      }
      const name = member.name.getText(source);
      if (!FOR_ADAPTERS.test(name)) names.add(name);
    }
    members.set(node.name?.text ?? "", names);
  });
}

/** The page, and the types whose fields and functions it has to name. */
const PAGES: Record<string, string[]> = {
  options: [
    "LayerOptions",
    "StackOptions",
    "LayerClientOptions",
    "LayerGroupOptions",
    "DismissOptions",
    "DismissAllOptions",
    "UseStackOptions",
    "UseLayerStateOptions",
  ],
  call: ["LayerComponentProps", "LayerCallContext"],
  client: ["LayerHandle", "LayerStack", "LayerClient", "LayerState"],
};

const codeIn = (page: string): string[] =>
  [
    ...readFileSync(join(content, `${page}.mdx`), "utf8").matchAll(
      /`([^`\n]+)`/gu,
    ),
  ].map(([, code = ""]) => code);
const names = (code: string[], name: string): boolean =>
  code.some((text) =>
    new RegExp(`(?<![\\w$])${name}(?![\\w$])`, "u").test(text),
  );

const problems: string[] = [];
let checked = 0;
for (const [page, types] of Object.entries(PAGES)) {
  const code = codeIn(page);
  for (const type of types) {
    const fields = members.get(type);
    if (!fields?.size) problems.push(`the source has no type ${type}`);
    for (const field of fields ?? []) {
      checked += 1;
      if (!names(code, field)) {
        problems.push(`/reference/${page} doesn't name ${type}.${field}`);
      }
    }
  }
}

// What a program can import, from the built files.
const code = codeIn("imports");
for (const file of globSync(
  join(
    packages,
    "{core,react,preact,vue,solid,svelte,angular,lit,alpine}/dist/{index,store,cdn}.mjs",
  ),
)) {
  const source = readFileSync(file, "utf8");
  for (const [, list = ""] of source.matchAll(/^export \{([^}]*)\}/gmu)) {
    for (const entry of list.split(",")) {
      const name = entry.trim().split(" as ").at(-1)?.trim();
      if (!name) continue;
      checked += 1;
      if (!names(code, name)) {
        problems.push(`/reference/imports doesn't name ${name} of ${file}`);
      }
    }
  }
}

// Each release of the core has a page.
const log = readFileSync(join(packages, "core/CHANGELOG.md"), "utf8");
for (const [, version = ""] of log.matchAll(/^## (\d+\.\d+\.\d+)$/gmu)) {
  checked += 1;
  const page = `changelog/${version.replaceAll(".", "-")}`;
  if (!existsSync(join(content, `../${page}.mdx`))) {
    problems.push(`core ${version} has no page /${page}`);
  }
}

if (problems.length > 0) {
  console.error(
    [...new Set(problems)].map((line) => `check-reference: ${line}`).join("\n"),
  );
  process.exit(1);
}
console.log(`check-reference: ${checked} names from the source`);
