import { expect, test } from "./example";

test("both ways on the home page do the same", async ({ open, page }) => {
  await open("home");
  for (const [way, id] of [
    ["By hand", "one"],
    ["With Layers", "one two"],
  ] as const) {
    const remove = page
      .getByRole("region", { name: way })
      .getByRole("button", { name: "Delete" });
    await remove.click();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await remove.click();
    await page.getByRole("button", { name: "Confirm" }).click();
    await expect(page.locator("body")).toHaveAttribute("data-removed", id);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
});
