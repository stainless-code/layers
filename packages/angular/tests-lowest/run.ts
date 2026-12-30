/**
 * Runs `app.test.ts` against the lowest Angular that `peerDependencies` allows, so
 * that the range stays true. The workspace itself has only the newest version, so
 * the lowest one goes into a temporary folder. Needs `bun run build` and a network.
 */
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import pkg from "../package.json";

const range = pkg.peerDependencies["@angular/core"];
const lowest = /^(?:>=|\^)(\d+\.\d+\.\d+)$/.exec(range)?.[1];
if (!lowest) throw new Error(`Cannot read the lowest version from "${range}"`);

const packages = join(import.meta.dir, "../..");
const dir = mkdtempSync(join(tmpdir(), "layers-angular-"));

function run(...cmd: string[]): void {
  const { exitCode } = Bun.spawnSync(cmd, {
    cwd: dir,
    stdio: ["ignore", "inherit", "inherit"],
  });
  if (exitCode !== 0) throw new Error(`${cmd.join(" ")} failed (${exitCode})`);
}

try {
  writeFileSync(
    join(dir, "package.json"),
    JSON.stringify({
      private: true,
      type: "module",
      // zone.js and rxjs come as peers of this version.
      dependencies: {
        "@angular/common": lowest,
        "@angular/compiler": lowest,
        "@angular/core": lowest,
        "@angular/platform-browser": lowest,
        jsdom: pkg.devDependencies.jsdom,
        vitest: pkg.devDependencies.vitest,
      },
    }),
  );
  run("bun", "install", "--no-progress");
  for (const [from, name] of [
    ["core", "layers"],
    ["angular", "angular-layers"],
  ] as const) {
    for (const part of ["package.json", "dist"]) {
      cpSync(
        join(packages, from, part),
        join(dir, "node_modules/@stainless-code", name, part),
        { recursive: true },
      );
    }
  }
  for (const file of ["app.test.ts", "vitest.config.mjs"]) {
    cpSync(join(import.meta.dir, file), join(dir, file));
  }
  console.log(`Angular ${lowest}`);
  run("bunx", "vitest", "run");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
