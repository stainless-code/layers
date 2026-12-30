/**
 * Measures what a package adds to an app, minified and compressed with gzip, and writes
 * `sizes.json`. The home page and the comparison take their numbers from there.
 * React and the core of Layers are left out where the name says so.
 *
 * With `--check`, nothing is written. A number that is off by more than 0.1 kB is a
 * problem, and so is a page that names another one than `sizes.json`.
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

const measured = {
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

const isCheck = process.argv.includes("--check");
if (!isCheck) writeFileSync(file, `${JSON.stringify(measured, null, 2)}\n`);
const sizes = JSON.parse(readFileSync(file, "utf8")) as typeof measured;
const { core, react, oneDialog: one } = sizes;
/** The pages that name the numbers in their text. */
const pages: Record<string, string[]> = {
  "content/start/introduction.mdx": [
    `**${one.layers} kB**`,
    `core is ${core} kB`,
    `React ${react} kB`,
  ],
  "content/reference/imports.mdx": [core, react, one.layers].map(
    (size) => `| ${size} kB |`,
  ),
  "content/compare.mdx": [
    `| react-call | ${one["react-call"]} kB |`,
    `| nice-modal-react | ${one["nice-modal-react"]} kB |`,
    `| overlay-kit | ${one["overlay-kit"]} kB |`,
    `| Layers | ${one.layers} kB |`,
  ],
  "components/seo/faqs.ts": [
    `is ${one.layers} kB`,
    `core is ${core} kB`,
    `React ${react} kB`,
  ],
};
const problems = Object.entries(pages).flatMap(([page, texts]) => {
  const source = readFileSync(join(app, page), "utf8");
  return texts
    .filter((part) => !source.includes(part))
    .map((part) => `${page}: should say "${part}"`);
});

const numbers = ({ oneDialog, ...own }: typeof measured) =>
  Object.values({ ...own, ...oneDialog });
if (
  numbers(measured).some(
    (size, at) => Math.abs(size - numbers(sizes)[at]!) > 0.15,
  )
) {
  problems.push(`run docs:sizes, now it is ${JSON.stringify(measured)}`);
}
if (problems.length > 0) {
  console.error(`sizes: ${problems.join("\n")}`);
  process.exitCode = 1;
}
console.log(`sizes: ${JSON.stringify(sizes)}`);
