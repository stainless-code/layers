import { expect, test } from "@playwright/test";

import { product } from "../product";

test.beforeEach(({ page }) => page.goto(`${product.base}/`));

for (const [name, viewport] of [
  ["desktop", { width: 1440, height: 900 }],
  ["phone", { width: 390, height: 844 }],
] as const) {
  test.describe(name, () => {
    test.use({ viewport });

    test("each answer goes back to its line", async ({ page }) => {
      const stage = page.getByRole("region", { name: "Try it on this page" });
      await stage.getByRole("button", { name: "Several at once" }).click();
      const got = stage.locator("[data-got]");
      for (const [answer, value, file] of [
        ["Stay", "false", "router.ts"],
        ["Edit", '"edit"', "share.ts"],
        ["Keep them", "false", "files.ts"],
      ] as const) {
        await stage.getByRole("button", { name: answer, exact: true }).click();
        await expect(got).toContainText(value);
        await expect(got).toContainText(file);
      }
    });
  });
}

test("plays one question on its own, then waits", async ({ page }) => {
  const got = page.locator("[data-got]");
  await expect(got).toContainText("files.ts waits");
  await expect(got).toContainText("true", { timeout: 5000 });
  await expect(
    page.getByRole("dialog", { name: "What may Ada do?" }),
  ).toBeVisible({ timeout: 5000 });
});

test("a line runs from the keyboard, and Escape comes back to it", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  const line = page.getByRole("button", { name: /^Run router\.ts/u });
  await line.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Stay" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(line).toBeFocused();
  await expect(page.locator("[data-got]")).toContainText("false");
});
