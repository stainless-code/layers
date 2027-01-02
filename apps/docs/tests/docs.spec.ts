import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

import { product } from "../product";

const at = (route: string): string => product.base + route;
const EXAMPLE = at("/examples/confirm-dialog");

test("the framework of the reader is remembered", async ({ page }) => {
  await page.goto(EXAMPLE);
  const react = page.locator('[data-blume-view="React"] pre').first();
  const vue = page.locator('[data-title="ConfirmDialog.vue"]');
  await expect(react).toBeVisible();
  await expect(vue).toBeHidden();

  await page.getByRole("radio", { name: "Vue" }).check({ force: true });
  await expect(vue).toBeVisible();
  await page.reload();
  await expect(vue).toBeVisible();
  await expect(page.getByRole("radio", { name: "Vue" })).toBeChecked();

  await page.goto(`${EXAMPLE}?view=Svelte`);
  await expect(page.getByRole("radio", { name: "Svelte" })).toBeChecked();
  await expect(vue).toBeHidden();
});

test("the example runs in its page", async ({ page }) => {
  await page.goto(EXAMPLE);
  const status = page.locator(".live").getByRole("status");
  await page.getByRole("button", { name: "Delete project" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(status).toHaveText("The project is deleted.");
});

/** The button that starts an example, and what appears. */
const LIVE = [
  ["form-dialog", "Invite someone", "dialog"],
  ["drawer", "Filter", "dialog"],
  ["toast", "Archive a letter", ".toast"],
  ["progress", "Upload a photo", ".toast"],
  ["several-steps", "Start the tour", "dialog"],
] as const;
for (const [example, button, appears] of LIVE) {
  test(`the ${example} example runs in its page`, async ({ page }) => {
    await page.goto(at(`/examples/${example}`));
    const live = page.locator(".live");
    await expect(live.locator(appears)).toHaveCount(0);
    await live.getByRole("button", { name: button }).click();
    await expect(live.locator(appears)).toBeVisible();
  });
}

test("a click before the example has loaded isn't lost", async ({ page }) => {
  await page.route(/\/client\.[^/]+\.js$/u, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 700));
    await route.continue();
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(at("/guides/ask-before-closing"));
  await page.getByRole("button", { name: "Change name" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("on a phone, the first column of a wide table stays", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(at("/compare"));
  const box = page.locator(".prose .blume-table-scroll").first();
  const first = box.locator("td").first();
  const before = await first.boundingBox();
  // The build has broken the shadow before: it is there only after scrolling.
  const shadow = () =>
    first.evaluate((cell) => getComputedStyle(cell, "::after").opacity);
  expect(await shadow()).toBe("0");
  await box.evaluate((element) => {
    element.scrollLeft = 120;
  });
  await expect.poll(shadow).toBe("1");
  expect((await first.boundingBox())?.x).toBe(before?.x);
});

const routes = [
  ...readFileSync(
    join(import.meta.dirname, "../dist/sitemap.xml"),
    "utf8",
  ).matchAll(/<loc>([^<]+)<\/loc>/gu),
].map(([, address = ""]) => address.slice(product.site.length));

test("no page is wider than a small phone, or complains", async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 320, height: 700 });
  const problems: string[] = [];
  page.on("pageerror", (error) =>
    problems.push(`${page.url()}: ${error.message}`),
  );
  for (const route of routes) {
    await page.goto(route, { waitUntil: "load" });
    const width = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    if (width > 320) problems.push(`${route} is ${width} wide`);
  }
  expect(problems).toEqual([]);
});
