/**
 * Measures what a package adds to an app, minified and compressed with gzip, and writes
 * `sizes.json`. The home page and the comparison take their numbers from there.
 * React and the core of Layers are left out where the name says so.
 *
 * With `--check`, nothing is written, and an old number is a problem.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const app = join(import.meta.dirname, "..");
const examples = join(app, "../examples");
const file = join(app, "sizes.json");
const REACT = ["react", "react-dom", "react/jsx-runtime"];

async function kilobytes(entry: string, external: string[]): Promise<number> {
  const { outputs } = await Bun.build({
    entrypoints: [entry],
    external,
    minify: true,
    target: "browser",
    define: { "process.env.NODE_ENV": '"production"' },
  });
  const code = await Promise.all(outputs.map((output) => output.text()));
  return Math.round(gzipSync(code.join("")).length / 100) / 10;
}

const packages = join(app, "../../packages");
/** One confirm dialog, without the dialog itself, which is the same in all four. */
const oneDialog = (name: string): Promise<number> =>
  kilobytes(join(examples, `compare/react/${name}.tsx`), [
    ...REACT,
    "./Question",
  ]);

const sizes = {
  core: await kilobytes(join(packages, "core/dist/index.mjs"), []),
  react: await kilobytes(join(packages, "react/dist/index.mjs"), [
    ...REACT,
    "@stainless-code/layers",
  ]),
  oneDialog: {
    layers: await oneDialog("layers"),
    "react-call": await oneDialog("react-call"),
    "nice-modal-react": await oneDialog("nice-modal-react"),
    "overlay-kit": await oneDialog("overlay-kit"),
  },
};

const text = `${JSON.stringify(sizes, null, 2)}\n`;
if (!process.argv.includes("--check")) writeFileSync(file, text);
else if (readFileSync(file, "utf8") !== text) {
  console.error(`sizes: run docs:sizes, the numbers are now ${text}`);
  process.exit(1);
}
console.log(`sizes: ${JSON.stringify(sizes)}`);
