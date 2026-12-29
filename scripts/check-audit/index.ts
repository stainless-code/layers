#!/usr/bin/env bun
/**
 * Fails on a high or critical advisory that has no exception in
 * `.github/audit-exceptions.json`. An exception needs a reason and an end date, and is
 * only for tools: never for a package that users install with ours.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

import exceptions from "../../.github/audit-exceptions.json";
import type { Lock } from "./check-audit";
import { findProblems, installedWith, readReport } from "./check-audit";

const root = join(import.meta.dir, "../..");
const { status, stdout, stderr } = spawnSync("bun", ["audit", "--json"], {
  cwd: root,
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024,
});
if (status !== 0 && status !== 1)
  throw new Error(`\`bun audit\` failed (${status}): ${stderr}`);

const published = [...new Bun.Glob("packages/*/package.json").scanSync(root)]
  .filter((path) => !JSON.parse(readFileSync(join(root, path), "utf8")).private)
  .map((path) => dirname(path));
const lock = Bun.JSONC.parse(
  readFileSync(join(root, "bun.lock"), "utf8"),
) as Lock;

const { problems, unused } = findProblems(
  readReport(stdout),
  exceptions,
  new Date().toISOString().slice(0, 10),
  installedWith(lock, published),
);

for (const line of unused) console.log(`::warning::${line}`);
for (const problem of problems) console.error(`::error::${problem}`);
if (problems.length > 0) process.exit(1);
console.log(
  `No high or critical advisory without an exception. Exceptions: ${exceptions.length}`,
);
