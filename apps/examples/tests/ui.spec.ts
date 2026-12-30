import { expect, test } from "./example";

for (const library of ["base-ui", "react-aria", "radix"]) {
  test(`${library}: a drawer, and a question inside of it`, async ({
    open,
    page,
  }) => {
    await open(library);
    const settings = page.getByRole("button", { name: "Settings" });
    const drawer = page.getByRole("dialog", { name: "Settings of Website" });
    const question = page.getByRole("alertdialog", { name: "Delete Website?" });
    const status = page.getByRole("status", { includeHidden: true });

    // Escape closes, and the focus is back.
    await settings.click();
    await expect(drawer).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toHaveCount(0);
    await expect(settings).toBeFocused();

    // Escape in the question closes only the question.
    await settings.click();
    await page.getByRole("button", { name: "Delete project" }).click();
    await expect(question).toBeVisible();
    await expect(page.getByRole("button", { name: "Keep it" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(question).toHaveCount(0);
    await expect(drawer).toBeVisible();

    // The answer is there before the drawer has gone.
    await page.getByRole("button", { name: "Delete project" }).click();
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(status).toHaveText("The project is deleted.");
    await expect(page.locator(".popup, .backdrop")).toHaveCount(0);
    await expect(settings).toBeFocused();
  });
}
