// `require()` finds every entry of every package, and gets the same file as `import`, so
// that Node loads one copy of the core for both. Run `bun run build` first. CI runs it
// in the oldest Node that the packages support.
const { readdirSync } = require("node:fs");
const { createRequire } = require("node:module");
const { join, resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

// Starts Alpine in the page as soon as it is loaded.
const NEEDS_A_PAGE = new Set(["@stainless-code/alpine-layers/cdn"]);

async function main() {
  console.log(`Node ${process.version}`);
  for (const directory of readdirSync("packages")) {
    const manifest = resolve("packages", directory, "package.json");
    const { name, exports: entries } = require(manifest);
    // From inside a package, its own name leads through its `exports`.
    const requireFrom = createRequire(manifest);
    for (const [entry, target] of Object.entries(entries)) {
      const id = join(name, entry);
      if (entry === "./package.json") continue;
      // The first condition that fits counts, so TypeScript must meet `types` first.
      const conditions = Object.keys(target);
      if (
        conditions.indexOf("types") > conditions.indexOf("import") ||
        conditions.at(-1) !== "default"
      )
        throw new Error(`${id}: wrong order, ${conditions.join(", ")}`);
      const file = requireFrom.resolve(id);
      if (file !== resolve("packages", directory, target.import))
        throw new Error(`require("${id}") leads to ${file}`);
      if (NEEDS_A_PAGE.has(id)) continue;
      const required = requireFrom(id);
      const imported = await import(pathToFileURL(file).href);
      for (const key of Object.keys(imported))
        if (required[key] !== imported[key])
          throw new Error(`${id}: two copies of ${key}`);
      console.log(`ok ${id} (${Object.keys(imported).length} names)`);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
