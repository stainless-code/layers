#!/usr/bin/env bun
// Compiles the examples of the package READMEs as an app would: against the built
// declarations, so run `bun run build` first.
import { mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

import { $ } from "bun";

const CHECKERS: Record<string, string[]> = {
  vue: ["vue-tsc", "--noEmit", "-p"],
  svelte: ["svelte-check", "--output", "human", "--tsconfig"],
};
/** What an example may use without showing it. */
const GLOBALS =
  "declare function deleteItem(): void;\ndeclare function AppRoutes(): null;\n";

const failed: string[] = [];
for (const pkg of readdirSync("packages")) {
  const readme = readFileSync(join("packages", pkg, "README.md"), "utf8");
  const blocks = [...readme.matchAll(/^```(tsx?|vue|svelte)\n(.*?)^```$/gms)];
  if (blocks.length === 0) continue;

  const dir = join("packages", pkg, "readme-check");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir);
  for (const [index, [, language, code]] of blocks.entries()) {
    // `// confirm.ts` or `<!-- App.vue -->` on the first line names the file.
    const name = code!.match(/^(?:\/\/|<!--) (\S+\.\w+)/)?.[1];
    await Bun.write(join(dir, name ?? `example-${index}.${language}`), code!);
  }
  await Bun.write(join(dir, "globals.d.ts"), GLOBALS);
  await Bun.write(
    join(dir, "tsconfig.json"),
    JSON.stringify({
      extends: "../tsconfig.json",
      compilerOptions: {
        customConditions: [],
        experimentalDecorators: true,
        noUnusedLocals: false,
        noUnusedParameters: false,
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
