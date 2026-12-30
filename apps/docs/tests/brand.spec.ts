import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

/**
 * The computer that runs the tests may have no graphics card, so the page gets the answer
 * from here. Nothing is drawn in either case.
 */
async function openBrand(page: Page, hasGraphics: boolean): Promise<string[]> {
  await page.addInitScript((answer) => {
    HTMLCanvasElement.prototype.getContext = ((
      _kind: string,
      options?: WebGLContextAttributes,
    ) =>
      answer && options?.failIfMajorPerformanceCaveat
        ? { getExtension: () => null }
        : null) as unknown as HTMLCanvasElement["getContext"];
  }, hasGraphics);
  const scripts: string[] = [];
  page.on("request", (request) => {
    if (/\/steel\.[^/]+\.js$/u.test(request.url())) scripts.push(request.url());
  });
  await page.goto("/layers/brand");
  await page.waitForLoadState("networkidle");
  expect(scripts).toHaveLength(0);
  return scripts;
}

async function pressMilled(page: Page): Promise<void> {
  const milled = page.getByRole("button", { name: "Milled" });
  await milled.click();
  await expect(milled).toHaveAttribute("aria-pressed", "true");
  const picture = page.getByAltText("The Layers logo in steel");
  await expect(picture).toBeVisible();
  await expect(picture).toHaveAttribute("src", /milled/u);
}

test("the logo in 3D loads when somebody comes near it", async ({ page }) => {
  const scripts = await openBrand(page, true);
  await page.getByRole("button", { name: "Milled" }).hover();
  await expect.poll(() => scripts.length).toBe(1);
  await pressMilled(page);
});

test("without a graphics card, the logo stays a picture", async ({ page }) => {
  const scripts = await openBrand(page, false);
  await pressMilled(page);
  await page.waitForLoadState("networkidle");
  expect(scripts).toHaveLength(0);
});
