import { expect, test } from "./example";

test("the panel shows what is open", async ({ open, page }) => {
  await open("inspect");
  const remove = page.getByRole("button", { name: "Delete", exact: true });
  await page.getByRole("button", { name: /open tanstack devtools/iu }).click();
  const panel = page.getByText("Stainless Code", { exact: true });
  await expect(panel).toHaveCount(1);
  await remove.click();
  await expect(
    page.getByRole("cell", { name: '["confirm"]', exact: true }),
  ).toBeVisible();
});
