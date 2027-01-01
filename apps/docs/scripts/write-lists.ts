/**
 * The home page, the changelog and the roadmap have a layout of their own, and Blume
 * writes a Markdown file only for the pages in `content/`. This writes the three for
 * agents. Without it, `index.md` would be the list of pages, which is `llms.txt`.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { compare } from "../pages/_changelog/releases";
import { asks, choices, facts, steps, ways } from "../pages/_home/content";
import { parts, STATES } from "../pages/_roadmap/parts";
import type { State } from "../pages/_roadmap/parts";
import { product } from "../product";
import sizes from "../sizes.json";

const HOME = product.site + product.base;
const app = join(import.meta.dirname, "..");
const write = (name: string, lines: string[]): void =>
  writeFileSync(join(app, "dist", `${name}.md`), `${lines.join("\n")}\n`);

const linkOf = (label: string, href: string): string =>
  `[${label}](${href.startsWith("/") ? `${HOME}${href}.md` : href})`;

const example = readFileSync(
  join(app, "../examples/home/react/with-layers.tsx"),
  "utf8",
);
const [, code = ""] =
  /\/\/ #region code\n([\s\S]*?)\n\/\/ #endregion/u.exec(example) ?? [];
write("index", [
  `# ${product.name}: can my code wait for an answer?`,
  "",
  "Layers opens dialogs, drawers and toasts from any line of your code, and brings the answer back to that line. For React, Vue, Svelte, Solid, Angular, Preact, Lit and Alpine.",
  "",
  `Start with ${linkOf("your first dialog", product.start)}, or read ${linkOf("what Layers is", "/start/introduction")}. All pages for agents are in [llms.txt](${HOME}/llms.txt).`,
  "",
  "```tsx",
  code,
  "```",
  "",
  ways.withLayers.text,
  "",
  "## You choose",
  "",
  ...choices.map(
    ({ title, text, href, link }) =>
      `- **${title}.** ${text} ${linkOf(link, href)}`,
  ),
  "",
  "## What else you can ask",
  "",
  ...asks.map(
    ({ question, code: name, text, href }) =>
      `- **${question}** ${linkOf(`\`${name}\``, href)} ${text}`,
  ),
  "",
  "## How it works",
  "",
  ...steps.map(
    ({ title, text, code: line }, index) =>
      `${index + 1}. **${title}.** ${text} \`${line.replaceAll("\n", "; ")}\``,
  ),
  "",
  "## Good to know",
  "",
  ...facts(sizes).map(
    ({ title, text, href, link }) =>
      `- **${title}.** ${text} ${linkOf(link, href)}`,
  ),
]);

const releases = readdirSync(join(app, "content/changelog"))
  .map((file) => {
    const source = readFileSync(join(app, "content/changelog", file), "utf8");
    const { changelog, date, description } = Bun.YAML.parse(
      source.split("---\n")[1] ?? "",
    ) as {
      changelog: { version: string };
      date: string;
      description: string;
    };
    return { ...changelog, day: String(date).slice(0, 10), description };
  })
  .toSorted((a, b) => compare(b.version, a.version));
write("changelog", [
  `# ${product.name} changelog`,
  "",
  ...releases.map(
    ({ day, description, version }) =>
      `- [${version}](${HOME}/changelog/${version.replaceAll(".", "-")}.md), ${day}: ${description}`,
  ),
]);

write("roadmap", [
  `# ${product.name} roadmap`,
  ...(Object.keys(STATES) as State[]).flatMap((state) => [
    "",
    `## ${STATES[state].group}`,
    "",
    ...parts
      .filter((part) => part.state === state)
      .map(({ page, question, text, work }) => {
        const link = page
          ? ` [Read how](${HOME}${page}.md)`
          : work
            ? ` [On GitHub](${product.repository}/issues/${work})`
            : "";
        return `- **${question}** ${text}${link}`;
      }),
  ]),
]);
console.log(`write-lists: ${releases.length} releases, ${parts.length} parts`);
