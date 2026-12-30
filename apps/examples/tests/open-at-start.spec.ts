import { expect, test } from "./example";

test("in StrictMode, an effect shows one dialog", async ({ open, page }) => {
  await open("open-at-start");
  const dialog = page.getByRole("dialog", { name: "Welcome" });
  await expect(dialog).toHaveCount(1);
  await page.getByRole("button", { name: "Start" }).click();
  await expect(dialog).toHaveCount(0);
});
