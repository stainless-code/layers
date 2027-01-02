import { expect, test } from "./example";

test("a toast can be clicked while a dialog is open, and outlives it", async ({
  open,
  page,
}) => {
  await page.clock.install();
  await open("toast-in-dialog");
  const toasts = page.locator(".toast");
  const read = page.getByRole("button", { name: "Read the letter" });
  const status = page.getByRole("status");
  await read.click();
  const dialog = page.getByRole("dialog", { name: "A letter from Ada" });

  await page.getByRole("button", { name: "Archive" }).click();
  await expect(status).toHaveText("In the archive");
  await expect(toasts).toHaveCount(1);
  await expect(dialog.locator(".toast")).toHaveCount(1);
  await toasts.getByRole("button", { name: "Undo" }).click();
  await expect(status).toHaveText("In your inbox");
  await expect(toasts).toHaveCount(0);

  // The dialog goes, the toast stays, and its time goes on.
  await page.getByRole("button", { name: "Archive" }).click();
  await expect(toasts).toHaveCount(1);
  await page.mouse.move(0, 0);
  await page.clock.runFor(3000);
  await page.getByRole("button", { name: "Close" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(toasts).toBeVisible();
  await page.clock.runFor(1000);
  await expect(toasts).toHaveCount(1);

  // And back into the next dialog.
  await read.click();
  await expect(dialog.locator(".toast")).toBeVisible();
  await page.clock.runFor(1500);
  await expect(toasts).toHaveCount(0);
});

test("the keyboard reaches a toast from inside of the dialog", async ({
  open,
  page,
}) => {
  await open("toast-in-dialog");
  await page.getByRole("button", { name: "Read the letter" }).press("Enter");
  await page.getByRole("button", { name: "Archive" }).press("Enter");
  const undo = page.getByRole("button", { name: "Undo" });
  await expect(undo).toBeVisible();
  await page.getByRole("button", { name: "Close" }).focus();
  await page.keyboard.press("Tab");
  await expect(undo).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toHaveText("In your inbox");
  await expect(page.getByRole("dialog")).toBeVisible();
});
