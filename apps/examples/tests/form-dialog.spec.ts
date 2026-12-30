import { expect, test } from "./example";

test("the values come back, or nothing", async ({ open, page }) => {
  await open("form-dialog");
  const add = page.getByRole("button", { name: "Invite someone" });
  const dialog = page.getByRole("dialog", { name: "Invite to Design" });
  const status = page.getByRole("status");

  await add.click();
  await expect(page.getByRole("textbox", { name: "Email" })).toBeFocused();
  // The browser checks the fields, so the dialog stays.
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(dialog).toBeVisible();

  await page.getByRole("textbox").fill("ada@example.com");
  await page.getByRole("combobox", { name: "Role" }).selectOption("Editor");
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(status).toHaveText("ada@example.com is invited as Editor.");
  await expect(add).toBeFocused();

  await add.click();
  await page.getByRole("textbox").fill("grace@example.com");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(status).toHaveText("ada@example.com is invited as Editor.");
});
