/**
 * The changelog and the roadmap are pages with a layout of their own, and Blume writes a
 * Markdown file only for the pages in `content/`. This writes the two for agents.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { parts, STATES } from "../pages/_roadmap/parts";
import type { State } from "../pages/_roadmap/parts";
import { product } from "../product";
import { newestFirst } from "./releases";

const HOME = product.site + product.base;
const app = join(import.meta.dirname, "..");
const write = (name: string, lines: string[]): void =>
  writeFileSync(join(app, "dist", `${name}.md`), `${lines.join("\n")}\n`);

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
  .toSorted(newestFirst);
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
