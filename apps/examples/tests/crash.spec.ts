import { test as base } from "@playwright/test";

import { portOf } from "../frameworks";
import type { Framework } from "../frameworks";
import { expect } from "./example";

/** These have a way to catch it. Angular and Lit draw each dialog on its own. */
const CATCHING: Framework[] = ["react", "preact", "vue", "solid", "svelte"];

base("a dialog that throws goes away and answers", async ({ page }, info) => {
  const framework = CATCHING.find((name) => name === info.project.name);
  base.skip(!framework, "this framework has no way to catch it");
  await page.goto(`http://localhost:${portOf(framework!)}/crash/${framework}/`);

  await page.getByRole("button", { name: "Protected", exact: true }).click();
  const status = page.getByRole("status");
  await expect(status).toHaveText("It couldn’t be shown.");

  // And the next dialog opens as usual.
  await page.getByRole("button", { name: "Ada" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await page.getByRole("button", { name: "Close" }).click();
  await expect(status).toHaveText("You saw it.");
});

/** If one of these fails, the page about errors has to say something else. */
base("without protection, nobody answers", async ({ page }, info) => {
  const framework = CATCHING.find((name) => name === info.project.name);
  base.skip(!framework, "tried by hand");
  await page.goto(`http://localhost:${portOf(framework!)}/crash/${framework}/`);
  await page.getByRole("button", { name: "Unprotected" }).click();
  await page.waitForTimeout(300);
  await expect(page.getByText("It couldn’t be shown.")).toHaveCount(0);
  await expect(page.getByText("You saw it.")).toHaveCount(0);
  // React takes the whole page away.
  await expect(page.getByRole("button", { name: "Ada" })).toHaveCount(
    framework === "react" ? 0 : 1,
  );
});
