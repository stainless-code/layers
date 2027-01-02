import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { product } from "../product";

const address = `${product.base}/cases`;
const open = async (page: Page, id: string) => {
  await page.goto(`${address}#${id}`);
  await expect(page.locator("[data-cases]")).toHaveAttribute("data-ready", "");
  const part = page.locator(`#${id}`);
  // To the middle, at once: where the scene is decides where the card stands.
  await part
    .locator(".stage")
    .evaluate((stage) =>
      stage.scrollIntoView({ behavior: "instant", block: "center" }),
    );
  return part;
};
const marked = (part: ReturnType<Page["locator"]>) =>
  part.locator("[data-caller] [data-marked] em");

test("the same open question changes its look, and the answer lands in the same line", async ({
  page,
}) => {
  const faces = await open(page, "faces");
  const held = faces.locator(".held li");
  await expect(held).toContainText("open");
  const name = await held.locator("code").textContent();
  const caller = await faces.locator("[data-caller] pre").textContent();
  for (const [face, selector] of [
    ["Drawer", ".drawer"],
    ["Toast", ".toast"],
    ["Terminal", ".prompt"],
    ["Dialog", ".dialog"],
    ["Terminal", ".prompt"],
  ] as const) {
    await faces.getByRole("button", { name: face }).click();
    await expect(faces.locator(selector)).toContainText("Cancel booking 2047?");
    await expect(held.locator("code")).toHaveText(name!);
    expect(await faces.locator("[data-caller] pre").textContent()).toBe(caller);
  }
  await faces.getByLabel("Cancel booking 2047?").pressSequentially("y");
  await expect(marked(faces)).toHaveText("= true");
  await expect(faces.getByText("Booking 2047 is cancelled.")).toBeVisible();
});

test("a test answers without a screen, also a question from before", async ({
  page,
}) => {
  const faces = await open(page, "faces");
  await expect(faces.locator(".dialog")).toBeVisible();
  await faces.getByRole("button", { name: "No screen, a test" }).click();
  await expect(faces.getByText("✓ cancels a booking")).toBeVisible();
  await expect(marked(faces)).toHaveText("= true");
  await expect(faces.locator(".dialog")).toHaveCount(0);
});

test("the focus goes into the dialog, and back to its button", async ({
  page,
}) => {
  const faces = await open(page, "faces");
  await faces.getByRole("button", { name: "Keep it" }).click();
  await expect(faces.locator(".dialog")).toHaveCount(0);
  const cancel = faces.getByRole("button", { name: "Cancel 2048" });
  await cancel.press("Enter");
  await expect(faces.getByRole("button", { name: "Keep it" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(cancel).toBeFocused();
  await expect(marked(faces)).toHaveText("= false");
});

test("the export goes on when you leave, hide it or scroll on, and ends with a file", async ({
  page,
}) => {
  test.setTimeout(40_000);
  const part = await open(page, "export");
  const held = part.locator(".held li");
  const corner = page.getByRole("region", { name: "Running export" });
  await part.getByRole("button", { name: "Export all" }).press("Enter");
  await part.getByRole("button", { name: "Meters" }).click();
  await expect(part.getByRole("heading", { name: "Meters" })).toBeVisible();
  await expect(part.locator(".card")).toBeVisible();

  await part.getByRole("button", { name: "Hide" }).press("Enter");
  const pill = part.getByRole("button", { name: /^Export \d+ %$/u });
  await expect(pill).toBeFocused();
  await expect(held).toContainText("hidden by you");
  const before = await held.textContent();
  await expect(held).not.toHaveText(before!);
  await pill.press("Enter");
  await expect(part.getByRole("button", { name: "Hide" })).toBeFocused();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());

  await page.locator("#undo .foot").scrollIntoViewIfNeeded();
  await expect(corner.getByText("Exporting December")).toBeVisible();
  const save = corner.getByRole("link", { name: "Save file" });
  await expect(save).toBeVisible({ timeout: 20_000 });
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    save.click(),
  ]);
  const rows = readFileSync(await download.path(), "utf8").split("\n");
  expect(rows).toHaveLength(18_241);
  expect(download.suggestedFilename()).toBe("invoices-december.csv");
});

test("hiding the card in the corner keeps the focus", async ({ page }) => {
  const part = await open(page, "export");
  await part.getByRole("button", { name: "Export all" }).click();
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  const corner = page.getByRole("region", { name: "Running export" });
  await corner.getByRole("button", { name: "Hide" }).press("Enter");
  await expect(
    part.getByRole("button", { name: /^Export \d+ %$/u }),
  ).toBeFocused();
});

test("the button that starts the export keeps the focus", async ({ page }) => {
  const part = await open(page, "export");
  const start = part.getByRole("button", { name: /^Export/u }).first();
  await start.press("Enter");
  await expect(part.locator(".card")).toBeVisible();
  await expect(start).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(part.locator(".held li")).toHaveCount(1);
});

test("a second question answers the first one with a no", async ({ page }) => {
  const faces = await open(page, "faces");
  await expect(faces.locator(".dialog")).toBeVisible();
  await faces.getByRole("button", { name: "Toast" }).click();
  await faces.getByRole("button", { name: "Cancel 2046" }).click();
  await expect(faces.locator(".toast:not(.leaving)")).toContainText(
    "Cancel booking 2046?",
  );
  await faces.getByRole("button", { exact: true, name: "Yes" }).click();
  await expect(
    faces.getByRole("button", { name: "Book again 2046" }),
  ).toBeFocused();
  await expect(
    faces.getByRole("button", { name: "Cancel 2047" }),
  ).toBeVisible();
});

test("the terminal takes a capital letter, and forgets a wrong one", async ({
  page,
}) => {
  const faces = await open(page, "faces");
  await expect(faces.locator(".dialog")).toBeVisible();
  await faces.getByRole("button", { name: "Terminal" }).click();
  await faces.getByLabel("Cancel booking 2047?").pressSequentially("xY");
  await expect(marked(faces)).toHaveText("= true");
});

test("closing the card stops the export", async ({ page }) => {
  const part = await open(page, "export");
  const start = part.getByRole("button", { name: "Export all" });
  await start.click();
  await part.getByRole("button", { name: "Cancel" }).click();
  await expect(part.locator(".held")).toContainText("Nothing is open");
  await expect(start).toBeEnabled();
  const past = await part.locator(".past").textContent();
  await page.waitForTimeout(600);
  expect(await part.locator(".past").textContent()).toBe(past);
});

test("each deleted file has its own line, clock and way back", async ({
  page,
}) => {
  test.setTimeout(30_000);
  const part = await open(page, "undo");
  const rows = part.locator(".held li");
  const first = part.getByRole("button", { name: "Delete Stair detail.dwg" });
  await first.press("Enter");
  // The focus is on the next file.
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(rows).toHaveCount(3);
  await expect(marked(part)).toHaveText("3 wait");
  await page.keyboard.press("Control+z");
  await expect(rows).toHaveCount(2);
  await expect(
    part.getByText("Site photos.zip", { exact: true }),
  ).toBeVisible();

  // While one has the focus, its clock stands still.
  const undo = part.getByRole("button", { name: "Undo" });
  await undo.first().focus();
  await expect(part.locator(".server")).toContainText("deleted 1", {
    timeout: 9000,
  });
  await page.waitForTimeout(700);
  await expect(undo).toHaveCount(1);
  await undo.press("Enter");
  await expect(first).toBeVisible();
  await expect(marked(part)).toHaveText("= true");
  await part.getByRole("button", { name: "Put all back" }).click();
  await expect(part.getByText("5 files")).toBeVisible();
});

test("the keyboard takes back one file after the other, and never loses its place", async ({
  page,
}) => {
  test.setTimeout(30_000);
  const part = await open(page, "undo");
  const rows = part.locator(".held li");
  const focused = () =>
    page.evaluate(() => document.activeElement?.getAttribute("data-file"));
  const button = (name: string) =>
    part.getByRole("button", { name: `Delete ${name}` });
  await button("Stair detail.dwg").press("Enter");
  await page.keyboard.press("Enter");
  await expect(rows).toHaveCount(2);
  await page.keyboard.press("Control+z");
  await expect(button("Window list.xlsx")).toBeVisible();
  expect(await focused()).toBe("Site photos.zip");
  await page.keyboard.press("Control+z");
  await expect(button("Stair detail.dwg")).toBeVisible();
  await expect(part.getByText("5 files")).toBeVisible();

  // When the time is up, the list changes again.
  await page.keyboard.press("Enter");
  await expect(part.locator(".server")).toContainText("deleted 1", {
    timeout: 9000,
  });
  expect(await focused()).toBe("Structural report.pdf");

  // A click on an empty place takes the focus away, and the key still counts here.
  await page.keyboard.press("Enter");
  await part.locator("h3").click();
  await page.keyboard.press("Control+z");
  await expect(button("Structural report.pdf")).toBeVisible();
});

test("leaving the page ends everything, and it starts again", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("pageerror", ({ message }) => problems.push(message));
  const part = await open(page, "export");
  await part.getByRole("button", { name: "Export all" }).click();
  await expect(part.locator(".card")).toBeVisible();
  await page.getByRole("link", { name: "Roadmap" }).first().click();
  await expect(page).toHaveURL(/roadmap$/u);
  await page.waitForTimeout(500);
  await page.goBack();
  await expect(part.getByRole("button", { name: "Export all" })).toBeEnabled();
  await expect(part.locator(".card")).toHaveCount(0);
  await part.getByRole("button", { name: "Export all" }).click();
  await expect(part.locator(".card")).toHaveCount(1);
  expect(problems).toEqual([]);
});

test("words and code are there without a script", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(address);
  await expect(page.locator("noscript .real")).toBeVisible();
  await expect(page.getByText("await undo.open")).toBeVisible();
  await expect(
    page.getByText("setTimeout(() => end(false), left)"),
  ).toBeVisible();
  await expect(page.getByText("The clock. Layers has none")).toBeVisible();
  await context.close();
});
