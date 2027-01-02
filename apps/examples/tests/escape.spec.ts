import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { Page } from "@playwright/test";

import { expect, test } from "./example";

const listener = readFileSync(
  join(import.meta.dirname, "../escape/react/escape.ts"),
  "utf8",
);

/** As the computer sends it: once, and again and again while the key is down. */
async function holdEscape(page: Page): Promise<void> {
  for (let time = 0; time < 10; time += 1) {
    await page.keyboard.down("Escape");
    await page.waitForTimeout(50);
  }
  await page.keyboard.up("Escape");
}

for (const { name, hasListener, left } of [
  { name: "With the dialog element", hasListener: true, left: 2 },
  { name: "With a dialog of your own", hasListener: true, left: 2 },
  { name: "With the dialog element", hasListener: false, left: 0 },
  { name: "With a dialog of your own", hasListener: false, left: 2 },
]) {
  test(`Escape held down, ${name}, listener: ${hasListener}`, async ({
    open,
    page,
  }) => {
    if (!hasListener) {
      await page.route("**/escape.ts", (route) =>
        route.fulfill({ body: "", contentType: "text/javascript" }),
      );
    }
    await open("escape");
    const dialogs = page.getByRole("dialog", { includeHidden: true });
    await page.getByRole("button", { name }).click();
    for (const number of [1, 2]) {
      const dialog = page.getByRole("dialog", { name: `Card ${number}` });
      await dialog.getByRole("button", { name: "One more" }).click();
    }
    await expect(dialogs).toHaveCount(3);

    await holdEscape(page);
    await expect(dialogs).toHaveCount(left);
    if (left === 0) return;
    await page.keyboard.press("Escape");
    await expect(dialogs).toHaveCount(left - 1);
  });
}

test("Escape for a word that somebody types closes nothing", async ({
  open,
  page,
}) => {
  await open("escape");
  for (const name of ["With the dialog element", "With a dialog of your own"]) {
    await page.getByRole("button", { name }).click();
    const dialog = page.getByRole("dialog", { name: "Card 1" });
    await dialog.getByRole("textbox").focus();
    const browser = await page.context().newCDPSession(page);
    await browser.send("Input.imeSetComposition", {
      text: "に",
      selectionStart: 1,
      selectionEnd: 1,
    });
    // A browser sends 229 for a key that the keyboard of the language takes.
    for (const code of [229, 27]) {
      await browser.send("Input.dispatchKeyEvent", {
        type: "rawKeyDown",
        key: "Escape",
        code: "Escape",
        windowsVirtualKeyCode: code,
      });
    }
    await page.waitForTimeout(100);
    await expect(dialog).toBeVisible();
    await browser.send("Input.insertText", { text: "に" });
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  }
});

// The page says which libraries need the listener. A change there has to change the page.
for (const { library, left } of [
  { library: "base-ui", left: 0 },
  { library: "radix", left: 0 },
  { library: "react-aria", left: 1 },
  { library: "ui-sdk", left: 0 },
]) {
  for (const hasListener of [false, true]) {
    test(`Escape held down in ${library}, listener: ${hasListener}`, async ({
      open,
      page,
    }) => {
      if (hasListener) await page.addInitScript(listener);
      await open(library);
      const drawer = page.getByRole("dialog", { includeHidden: true });
      const question = page.getByRole("alertdialog", { name: "Delete" });
      await page.getByRole("button", { name: "Settings" }).click();
      await page.getByRole("button", { name: "Delete project" }).click();
      await expect(page.getByRole("button", { name: "Keep it" })).toBeFocused();

      await holdEscape(page);
      await expect(question).toHaveCount(0);
      await expect(drawer).toHaveCount(hasListener ? 1 : left);
    });
  }
}
