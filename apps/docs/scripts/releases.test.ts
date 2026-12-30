import { expect, test } from "bun:test";

import { newestFirst } from "./releases";

const sorted = (...releases: [version: string, day: Date | string][]) =>
  releases
    .map(([version, day]) => ({ version, day }))
    .toSorted(newestFirst)
    .map(({ version }) => version);

test("the last day comes first, also when an older line got a fix", () => {
  expect(sorted(["0.3.0", "2026-12-30"], ["0.2.7", "2026-12-31"])).toEqual([
    "0.2.7",
    "0.3.0",
  ]);
});

test("on the same day, the higher number comes first", () => {
  const day = new Date("2026-12-30");
  expect(sorted(["0.2.9", day], ["0.3.0", day], ["0.2.10", day])).toEqual([
    "0.3.0",
    "0.2.10",
    "0.2.9",
  ]);
});
