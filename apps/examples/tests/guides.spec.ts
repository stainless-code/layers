import { expect, test } from "./example";

test("a plain function asks", async ({ open, page }) => {
  await open("open-from-anywhere");
  const status = page.getByRole("status");
  const remove = page.getByRole("button", { name: "Delete the shop" });

  await remove.click();
  await page.keyboard.press("Escape");
  await expect(status).toHaveText("Projects: Website, Shop");
  await remove.click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(status).toHaveText("Projects: Website");
});

test("messages wait in line", async ({ open, page }) => {
  await open("one-at-a-time");
  await page.getByRole("button", { name: "Send three messages" }).click();
  const dialog = page.getByRole("dialog");
  for (const [title, waiting] of [
    ["Your backup is done.", "2 more"],
    ["Ada shared a file with you.", "1 more"],
    ["Your plan ends tomorrow.", "This is the last one."],
  ] as const) {
    await expect(dialog).toHaveCount(1);
    await expect(dialog).toHaveAccessibleName(title);
    await expect(dialog).toContainText(waiting);
    await page.keyboard.press("Enter");
  }
  await expect(dialog).toHaveCount(0);
});

test("loads, fails, and tries again", async ({ open, page }) => {
  await open("load-data");
  await page.getByRole("button", { name: "Who is Ada?" }).click();
  const dialog = page.getByRole("dialog", { name: "Person" });
  await expect(dialog).toContainText("Loading…");
  await expect(dialog.getByRole("alert")).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(dialog).toContainText("Loading…");
  await expect(dialog).toContainText("Ada works in Design.");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("stays open while it saves", async ({ open, page }) => {
  await open("save-before-closing");
  await page.getByRole("button", { name: "Rename" }).click();
  const dialog = page.getByRole("dialog", { name: "Rename the project" });
  await page.getByRole("textbox").fill("Shop");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Saving…" })).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("alert")).toHaveText(
    "That didn’t work. Try again.",
  );
  await expect(page.getByRole("textbox")).toHaveValue("Shop");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveText(
    "The project is called Shop.",
  );
});

test("a question inside a dialog", async ({ open, page }) => {
  await open("one-inside-another");
  await page.getByRole("button", { name: "Settings" }).click();
  const outer = page.getByRole("dialog", { name: "Settings" });
  const inner = page.getByRole("dialog", { name: "Delete Website?" });
  await page.getByRole("button", { name: "Delete project" }).click();
  await expect(inner).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(inner).toHaveCount(0);
  await expect(outer).toBeVisible();
  await page.getByRole("button", { name: "Delete project" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveText("The project is deleted.");
});

test("Motion ends the layer, not the time limit", async ({ open, page }) => {
  await open("animate-motion");
  await page.getByRole("button", { name: "Say hello" }).click();
  const dialog = page.getByRole("dialog", { name: "Hello" });
  await expect(dialog).toHaveCSS("opacity", "1");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(60);
  await expect(dialog).toHaveCount(1);
  await expect(dialog).toHaveCount(0, { timeout: 800 });
});

test("CSS ends the layer, not the time limit", async ({ open, page }) => {
  await open("animate-css");
  await page.getByRole("button", { name: "Open" }).click();
  const panel = page.getByRole("dialog", { name: "Panel" });
  await expect(panel).toBeVisible();
  await page.waitForTimeout(400);
  await expect(panel).toBeVisible();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(60);
  await expect(panel).toHaveCount(1);
  await expect(panel).toHaveCount(0, { timeout: 600 });
});

test("follows the address", async ({ open, page }) => {
  await open("open-from-state");
  const dialog = page.getByRole("dialog", { name: "Photo sunset" });
  await page.getByRole("link", { name: "Sunset" }).click();
  await expect(dialog).toBeVisible();
  await page.goBack();
  await expect(dialog).toHaveCount(0);
  await page.goForward();
  await expect(dialog).toBeVisible();
  await page.reload();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  expect(new URL(page.url()).hash).toBe("");
});

test("three notes, and the number of the others", async ({ open, page }) => {
  await open("draw-it-yourself");
  const add = page.getByRole("button", { name: "New note" });
  for (let count = 0; count < 5; count += 1) await add.click();
  await expect(page.locator(".toast")).toHaveCount(3);
  await expect(page.getByText("2 more")).toBeVisible();
  await page.getByRole("button", { name: "Close" }).last().click();
  await expect(page.locator(".toast").last()).toContainText("Note 4");
  await expect(page.getByText("1 more")).toBeVisible();
});
