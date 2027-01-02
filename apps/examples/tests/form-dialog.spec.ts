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
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(status).toHaveText("ada@example.com is invited as Editor.");
});

test("closed by the browser is a no", async ({ open, page }, { project }) => {
  test.skip(project.name === "alpine", "it has the short form of the modal");
  await open("form-dialog");
  await page.getByRole("button", { name: "Invite someone" }).click();
  const dialog = page.getByRole("dialog", { name: "Invite to Design" });
  await dialog.evaluate((element) => element.closest("dialog")?.close());
  await expect(dialog).toHaveCount(0);
});

test("a file field inside doesn't close it", async ({ open, page }, info) => {
  test.skip(
    info.project.name === "alpine",
    "it has the short form of the modal",
  );
  await open("form-dialog");
  await page.getByRole("button", { name: "Invite someone" }).click();
  await page.getByRole("textbox").evaluate((field) => {
    field.dispatchEvent(new Event("cancel", { bubbles: true, composed: true }));
  });
  await expect(page.getByRole("dialog")).toBeVisible();
});
