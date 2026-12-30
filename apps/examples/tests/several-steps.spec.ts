import { expect, test } from "./example";

test("the steps come one after another", async ({ open, page }) => {
  await open("several-steps");
  const start = page.getByRole("button", { name: "Start the tour" });
  const dialog = page.getByRole("dialog");
  const status = page.getByRole("status");
  const next = page.getByRole("button", { name: "Next" });

  await start.click();
  for (const name of ["Welcome", "Search", "Share"]) {
    await expect(page.getByRole("dialog", { name })).toBeVisible();
    await expect(dialog).toHaveCount(1);
    await next.click();
  }
  await expect(status).toHaveText("You saw 3 of 3 steps.");
  await expect(dialog).toHaveCount(0);

  await start.click();
  await next.click();
  await expect(page.getByRole("dialog", { name: "Search" })).toBeVisible();
  await page.getByRole("button", { name: "Skip the rest" }).click();
  await expect(status).toHaveText("You saw 1 of 3 steps.");
  await expect(dialog).toHaveCount(0);
});
