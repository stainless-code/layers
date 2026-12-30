#!/usr/bin/env bun
// Compiles the programs of the package READMEs as an app would: against the built
// declarations, so run `bun run build` first. The name of a file stands above its code;
// code without a name is an excerpt, and isn't compiled.
import { mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

import { $ } from "bun";

const CHECKERS: Record<string, string[]> = {
  vue: ["vue-tsc", "--noEmit", "-p"],
  svelte: ["svelte-check", "--output", "human", "--tsconfig"],
};
const failed: string[] = [];
for (const pkg of readdirSync("packages")) {
  const readme = readFileSync(join("packages", pkg, "README.md"), "utf8");
  const files = [
    ...readme.matchAll(
      /^`([\w-]+\.(?:tsx?|vue|svelte))`:\n\n```\w+\n(.*?)^```$/gms,
    ),
  ];
  if (files.length === 0) continue;

  const dir = join("packages", pkg, "readme-check");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir);
  for (const [, name, code] of files) {
    await Bun.write(join(dir, name!), code!);
  }
  await Bun.write(
    join(dir, "tsconfig.json"),
    JSON.stringify({
      extends: "../tsconfig.json",
      compilerOptions: {
        customConditions: [],
        experimentalDecorators: true,
        noUnusedLocals: false,
        noUnusedParameters: false,
        // What a reader installs beside the package for the panel.
        paths: {
          "@tanstack/devtools": [
            "../../../apps/examples/node_modules/@tanstack/devtools",
          ],
        },
      },
      include: ["."],
    }),
  );
  const checker = CHECKERS[pkg] ?? ["tsc", "--noEmit", "-p"];
  const { exitCode } =
    await $`bunx --no-install ${checker} ${join(dir, "tsconfig.json")}`.nothrow();
  rmSync(dir, { recursive: true, force: true });
  console.log(`${exitCode === 0 ? "ok" : "FAILED"} ${pkg}/README.md`);
  if (exitCode !== 0) failed.push(pkg);
}
if (failed.length > 0) process.exit(1);
