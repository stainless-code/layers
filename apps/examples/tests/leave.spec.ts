import { expect, test } from "./example";

for (const router of [
  "react-router",
  "tanstack-router",
  "vue-router",
  "angular-router",
]) {
  test(`${router} waits for the answer`, async ({ open, page }) => {
    await open(`leave-${router}`);
    const inbox = page.getByRole("link", { name: "Inbox" });
    const field = page.getByRole("textbox", { name: "Your letter" });
    const dialog = page.getByRole("dialog", { name: "Save your changes?" });
    const status = page.getByRole("status");

    await inbox.click();
    await expect(status).toHaveText("In your inbox: Dear Ada,");
    await page.getByRole("link", { name: "Write" }).click();

    // A framework may insert the field first and its text a moment later.
    await expect(field).toHaveValue("Dear Ada,");
    await field.fill("Dear Grace,");
    await inbox.click();
    await expect(dialog).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(field).toHaveValue("Dear Grace,");
    expect(new URL(page.url()).hash).not.toContain("inbox");

    await inbox.click();
    await page.getByRole("button", { name: "Don’t save" }).click();
    await expect(status).toHaveText("In your inbox: Dear Ada,");

    // The button of the browser asks too.
    await page.getByRole("link", { name: "Write" }).click();
    await expect(field).toHaveValue("Dear Ada,");
    await field.fill("Dear Alan,");
    await page.goBack();
    await expect(dialog).toHaveCount(1);
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(status).toHaveText("In your inbox: Dear Alan,");
  });
}
