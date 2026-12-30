import { expect, test } from "./example";

test("each toast has its own time, and can undo", async ({ open, page }) => {
  await page.clock.install();
  await open("toast");
  const archive = page.getByRole("button", { name: "Archive a letter" });
  const status = page.getByRole("status");
  const toasts = page.locator(".toast");

  await archive.click();
  await expect(toasts).toHaveCount(1);
  await page.mouse.move(0, 0);
  await page.clock.runFor(3000);
  await archive.click();
  await page.mouse.move(0, 0);
  await expect(toasts).toHaveCount(2);
  await expect(status).toHaveText("Letters in your inbox: 1.");

  // The second one doesn't start the time of the first one again.
  await page.clock.runFor(2500);
  await expect(toasts).toHaveCount(1);

  // It stays while somebody points at it, and Undo is an answer.
  await toasts.hover();
  await page.clock.runFor(6000);
  await expect(toasts).toHaveCount(1);
  await toasts.getByRole("button", { name: "Undo" }).click();
  await expect(toasts).toHaveCount(0);
  await expect(status).toHaveText("Letters in your inbox: 2.");
});

test("the keyboard holds a toast and reaches Undo", async ({ open, page }) => {
  await page.clock.install();
  await open("toast");
  const toasts = page.locator(".toast");
  await page.getByRole("button", { name: "Archive a letter" }).focus();
  await page.keyboard.press("Enter");
  await expect(toasts).toHaveCount(1);

  await page.keyboard.press("Tab");
  await expect(toasts.getByRole("button", { name: "Undo" })).toBeFocused();
  await page.clock.runFor(6000);
  await expect(toasts).toHaveCount(1);

  // It gets five seconds again when the focus leaves.
  await page.keyboard.press("Shift+Tab");
  await page.clock.runFor(4000);
  await expect(toasts).toHaveCount(1);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(toasts).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveText(
    "Letters in your inbox: 3.",
  );
});
