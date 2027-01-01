import { expect, test } from "@playwright/test";

import { changelog, roadmap } from "../pages/_signature";
import { product } from "../product";

const at = (route: string): string => product.base + route;

test("the changelog shows what is new since your version", async ({ page }) => {
  await page.goto(at("/changelog"));
  await expect(page.getByText(changelog.lead)).toBeVisible();
  const have = page.getByLabel("You have");
  const answer = page.getByRole("status");
  const newer = page.locator("li[data-new]");
  const copy = page.locator("[data-copy-update]");
  const urgent = page.locator("[data-urgent]");
  await expect(newer).toHaveCount(0);
  await expect(copy).toBeHidden();
  await expect(urgent).toBeHidden();

  await have.selectOption("0.2.6");
  await expect(answer).toContainText("2 releases since then. 2 things");
  await expect(newer).toHaveCount(2);
  await expect(page.locator("[data-release='0.2.6']")).not.toHaveAttribute(
    "data-new",
  );
  await expect(
    page.getByText("You have this one").filter({ visible: true }),
  ).toHaveCount(1);
  await expect(urgent).toBeVisible();

  // The command follows the framework.
  await page.getByLabel("Update for").selectOption("Vue");
  await expect(copy).toContainText("npm i @stainless-code/vue-layers@latest");

  // Each step leads to the part of the page that says it.
  const step = page.locator("[data-step='0.3.0'] a");
  await step.click();
  await expect(page.locator("#look-at-this-before-you-update")).toBeVisible();

  // The choice is kept.
  await page.goto(at("/changelog"));
  await expect(have).toHaveValue("0.2.6");
  await have.selectOption("0.2.1");
  await expect(answer).toContainText("can’t be used");
  await have.selectOption("0.3.1");
  await expect(answer).toHaveText("You have the newest one.");
  await expect(urgent).toBeHidden();
  await expect(copy).toBeHidden();
});

test("a plate comes down for what is new, and its weight goes up", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(at("/changelog"));
  const release = page.locator("[data-release='0.3.0']");
  const heights = async () => ({
    plate: (await release.locator(".piece b").boundingBox())!.y,
    weight: (await release.locator(".weight").boundingBox())!.y,
    beam: (await release.locator(".beam").boundingBox())!.y,
  });
  await release.scrollIntoViewIfNeeded();
  const before = await heights();
  await page.getByLabel("You have").selectOption("0.2.6");
  await release.scrollIntoViewIfNeeded();
  const after = await heights();
  expect(after.plate - after.beam).toBeGreaterThan(before.plate - before.beam);
  expect(after.weight - after.beam).toBeLessThan(before.weight - before.beam);
});

test("a part of the roadmap shows its text, also from the keyboard", async ({
  page,
}) => {
  await page.goto(at("/roadmap"));
  await expect(page.getByText(roadmap.lead)).toBeVisible();
  const server = page.getByRole("button", { name: /^Server, ideas/u });
  const question = page.getByRole("heading", {
    name: "Can a dialog be on the page from the start?",
  });
  await expect(question).toBeHidden();
  await server.click();
  await expect(question).toBeVisible();
  await expect(server).toHaveAttribute("aria-pressed", "true");
  const data = page.getByRole("button", { name: /^Data, works today/u });
  await data.focus();
  await page.keyboard.press("Space");
  await expect(question).toBeHidden();
  await expect(
    page.getByRole("heading", { name: "Can a dialog load and save?" }),
  ).toBeVisible();
  await page.reload();
  await expect(data).toHaveAttribute("aria-pressed", "true");
});

test("both lists can be read without a script", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(at("/changelog"));
  await expect(page.getByLabel("You have")).toBeHidden();
  await expect(page.getByText("Pick the one you have")).toBeHidden();
  await expect(page.getByRole("heading", { name: /^0\.1\.0/u })).toBeVisible();
  await page.goto(at("/roadmap"));
  await page.getByRole("link", { name: /^Server, ideas/u }).click();
  await expect(page).toHaveURL(/#server$/u);
  for (const text of [/from the start/u, /load and save/u])
    await expect(page.getByRole("heading", { name: text })).toBeVisible();
  await context.close();
});
