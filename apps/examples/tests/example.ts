import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { test as base, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { build } from "vite";

import { FRAMEWORKS, portOf } from "../frameworks";

const app = join(import.meta.dirname, "..");

/** What jsDelivr sends for `/+esm`: a package and what it imports, in one file. */
const bundles = new Map<string, Promise<string>>();
const bundled = (entry: string): Promise<string> => {
  const known = bundles.get(entry);
  if (known) return known;
  const bundle = build({
    configFile: false,
    logLevel: "error",
    build: {
      write: false,
      minify: false,
      lib: {
        entry: join(app, entry),
        formats: ["es"],
      },
    },
  }).then((result) => {
    const [output] = Array.isArray(result) ? result : [result];
    if (!output || !("output" in output)) throw new Error("no bundle");
    return output.output[0].code;
  });
  bundles.set(entry, bundle);
  return bundle;
};

/** The four addresses that the pages use. */
const CDN: Record<string, () => Promise<string> | string> = {
  "@stainless-code/alpine-layers/cdn/+esm": () =>
    bundled("../../packages/alpine/dist/cdn.mjs"),
  "@stainless-code/alpine-layers/+esm": () =>
    bundled("../../packages/alpine/dist/index.mjs"),
  "alpinejs@3/dist/cdn.min.js": () =>
    readFileSync(join(app, "node_modules/alpinejs/dist/cdn.min.js"), "utf8"),
  "alpinejs@3/+esm": () => bundled("node_modules/alpinejs/dist/module.esm.js"),
};

/** Alpine examples are whole pages with two addresses of a CDN in them. */
async function openAlpine(page: Page, example: string): Promise<void> {
  const file = (path: string) => readFileSync(join(app, path), "utf8");
  await page.route("https://cdn.jsdelivr.net/npm/**", async (route) => {
    const [, path = ""] = route.request().url().split("/npm/");
    const body = await CDN[path]?.();
    if (body === undefined) return route.abort();
    return route.fulfill({
      body,
      contentType: "text/javascript",
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  });
  await page.route("https://example.test/", (route) =>
    route.fulfill({
      body: file(`${example}/alpine/index.html`),
      contentType: "text/html",
    }),
  );
  await page.goto("https://example.test/");
}

/** What Lit says in development about itself, and about the outlet of the package. */
const EXPECTED =
  /^Lit is in dev mode|^Element stack-outlet scheduled an update/u;

/** Opens one example in the framework of the project. Anything in the console fails it. */
export const test = base.extend<{ open: (example: string) => Promise<void> }>({
  open: async ({ page }, use, info) => {
    const said: string[] = [];
    page.on("pageerror", (error) => said.push(error.message));
    page.on("console", (message) => {
      if (
        ["error", "warning"].includes(message.type()) &&
        !EXPECTED.test(message.text())
      ) {
        said.push(message.text());
      }
    });
    await use(async (example) => {
      info.skip(
        !existsSync(join(app, example, info.project.name)),
        "this framework doesn't have it",
      );
      const framework = FRAMEWORKS.find((name) => name === info.project.name);
      if (framework) {
        await page.goto(
          `http://localhost:${portOf(framework)}/${example}/${framework}/`,
        );
      } else {
        await openAlpine(page, example);
      }
    });
    expect(said).toEqual([]);
  },
});

export { expect };
