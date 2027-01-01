import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { NOTES } from "./notes";
import { compare, toReleases } from "./releases";

const folder = join(import.meta.dirname, "../../content/changelog");
const entries = readdirSync(folder).map((file) => {
  const source = readFileSync(join(folder, file), "utf8");
  const [, head = "", ...body] = source.split(/^---$/mu);
  return {
    source,
    body: body.join("---"),
    data: Bun.YAML.parse(head) as { changelog: { version: string } },
  };
});
const releases = toReleases(entries);
const find = (version: string) =>
  releases.find((one) => one.version === version)!;

test("every page of a release is there, the newest first", () => {
  expect(releases).toHaveLength(entries.length);
  const versions = releases.map(({ version }) => version);
  expect(versions).toEqual(versions.toSorted((a, b) => compare(b, a)));
  expect(compare("0.10.0", "0.9.1")).toBeGreaterThan(0);
});

test("every release has a note, and it says something before an update when its page does", () => {
  expect(Object.keys(NOTES).toSorted(compare)).toEqual(
    releases.map(({ version }) => version).toSorted(compare),
  );
  for (const { version, work, before } of releases)
    expect(before !== undefined, version).toBe(work !== undefined);
});

test("what is urgent leads to a part of its page", () => {
  for (const { data, source } of entries) {
    const { urgent } = find(data.changelog.version);
    if (!urgent) continue;
    const headings = [...source.matchAll(/^## (.+)$/gmu)].map(
      ([, heading = ""]) =>
        `#${heading
          .toLowerCase()
          .replaceAll(/[^a-z0-9 -]/gu, "")
          .replaceAll(" ", "-")}`,
    );
    expect(headings).toContain(urgent.part);
    expect(source).toContain(urgent.text);
  }
});

test("a release without its built files is marked, and no other", () => {
  for (const { data, source } of entries)
    expect(find(data.changelog.version).isBroken ?? false).toBe(
      source.includes("Published without the built files"),
    );
});

test("what to look at isn't counted as a change, and packages aren't either", () => {
  expect(find("0.2.3").points).toHaveLength(4);
  expect(find("0.1.0").points).toHaveLength(7);
  expect(find("0.2.3").work).toContain("/changelog/0-2-3#");
});
