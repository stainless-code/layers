import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { test as base, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { build } from "vite";

import { FRAMEWORKS, portOf } from "../frameworks";

const app = join(import.meta.dirname, "..");

/** What jsDelivr sends for `/+esm`: the package and what it imports, in one file. */
let plugin: Promise<string> | undefined;
const bundledPlugin = (): Promise<string> => {
  plugin ??= build({
    configFile: false,
    logLevel: "error",
    build: {
      write: false,
      minify: false,
      lib: {
        entry: join(app, "../../packages/alpine/dist/cdn.mjs"),
        formats: ["es"],
      },
    },
  }).then((result) => {
    const [output] = Array.isArray(result) ? result : [result];
    if (!output || !("output" in output)) throw new Error("no bundle");
    return output.output[0].code;
  });
  return plugin;
};

/** Alpine examples are whole pages with two addresses of a CDN in them. */
async function openAlpine(page: Page, example: string): Promise<void> {
  const file = (path: string) => readFileSync(join(app, path), "utf8");
  await page.route("https://cdn.jsdelivr.net/npm/**", async (route) => {
    const url = route.request().url();
    const body = url.endsWith("/@stainless-code/alpine-layers/cdn/+esm")
      ? await bundledPlugin()
      : url.endsWith("/alpinejs@3/dist/cdn.min.js")
        ? file("node_modules/alpinejs/dist/cdn.min.js")
        : undefined;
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
