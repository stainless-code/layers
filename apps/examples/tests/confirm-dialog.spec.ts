import { expect, test } from "./example";

test.beforeEach(({ open }) => open("confirm-dialog"));

test("the answer comes back to the line that asked", async ({ page }) => {
  const remove = page.getByRole("button", { name: "Delete project" });
  const dialog = page.getByRole("dialog", { name: "Delete this project?" });
  const status = page.getByRole("status");
  await expect(status).toHaveText("The project is here.");
  await expect(dialog).toHaveCount(0);

  await remove.click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(status).toHaveText("The project is deleted.");
  await expect(dialog).toHaveCount(0);

  await remove.click();
  await dialog.getByRole("button", { name: "Keep it" }).click();
  await expect(status).toHaveText("You kept the project.");
});

test("the keyboard is enough", async ({ page }) => {
  const remove = page.getByRole("button", { name: "Delete project" });
  const dialog = page.getByRole("dialog");
  const keep = dialog.getByRole("button", { name: "Keep it" });
  const status = page.getByRole("status");

  await remove.focus();
  await page.keyboard.press("Enter");
  await expect(keep).toBeFocused();
  expect(await dialog.evaluate((element) => element.matches(":modal"))).toBe(
    true,
  );

  await page.keyboard.press("Escape");
  await expect(status).toHaveText("You kept the project.");
  await expect(dialog).toHaveCount(0);
  await expect(remove).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(keep).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(status).toHaveText("The project is deleted.");
  await expect(remove).toBeFocused();
});
