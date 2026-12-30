import { expect, it } from "bun:test";
import { join } from "node:path";

const packages = join(import.meta.dir, "../../packages");

/** Names that a built entry exports, with `export *` of the core followed. */
async function names(entry: string): Promise<string[]> {
  const code = await Bun.file(join(packages, entry)).text();
  const { exports } = new Bun.Transpiler({ loader: "js" }).scan(code);
  return code.includes('export * from "@stainless-code/layers"')
    ? [...exports, ...(await names("core/dist/index.mjs"))]
    : exports;
}

// Reads `dist`, so build first.
it.each([
  "react/dist/index.mjs",
  "preact/dist/index.mjs",
  "solid/dist/index.mjs",
  "vue/dist/index.mjs",
  "lit/dist/index.mjs",
  "angular/dist/index.mjs",
  "alpine/dist/index.mjs",
  "svelte/dist/index.mjs",
  "svelte/dist/store.mjs",
])("%s exports every name of the core", async (entry) => {
  const own = new Set(await names(entry));
  const core = await names("core/dist/index.mjs");
  expect(core.length).toBeGreaterThan(10);
  expect(core.filter((name) => !own.has(name))).toEqual([]);
});
