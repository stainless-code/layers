import { expect, test } from "./example";

test("asks before leaving, and only with changes", async ({ open, page }) => {
  await open("unsaved-changes");
  const inbox = page.getByRole("button", { name: "Inbox" });
  const write = page.getByRole("button", { name: "Write" });
  const field = page.getByRole("textbox", { name: "Your letter" });
  const status = page.getByRole("status");
  const dialog = page.getByRole("dialog", { name: "Save your changes?" });

  await inbox.click();
  await expect(status).toHaveText("In your inbox: Dear Ada,");
  await write.click();

  // A framework may insert the field first and its text a moment later.
  await expect(field).toHaveValue("Dear Ada,");
  await field.fill("Dear Grace,");
  await inbox.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(field).toHaveValue("Dear Grace,");

  await inbox.click();
  await page.getByRole("button", { name: "Don’t save" }).click();
  await expect(status).toHaveText("In your inbox: Dear Ada,");

  await write.click();
  await expect(field).toHaveValue("Dear Ada,");
  await field.fill("Dear Grace,");
  await inbox.click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(status).toHaveText("In your inbox: Dear Grace,");
});
