import { expect, test } from "./example";

for (const library of ["base-ui", "react-aria", "radix", "ui-sdk"]) {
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

test("ui-sdk: a press outside and a drag close the drawer, and not the question", async ({
  open,
  page,
}) => {
  await open("ui-sdk");
  const settings = page.getByRole("button", { name: "Settings" });
  const drawer = page.getByRole("dialog", { name: "Settings of Website" });
  const question = page.getByRole("alertdialog", { name: "Delete Website?" });

  await settings.click();
  await page.getByRole("button", { name: "Delete project" }).click();
  await expect(question).toBeVisible();
  await page.mouse.click(40, 40);
  await expect(question).toBeVisible();
  await page.getByRole("button", { name: "Keep it" }).click();
  await expect(question).toHaveCount(0);
  await page.mouse.click(40, 40);
  await expect(drawer).toHaveCount(0);

  // From the free part of the drawer towards its edge.
  await settings.click();
  await expect(drawer).toBeVisible();
  await expect
    .poll(async () => {
      const box = (await drawer.boundingBox())!;
      return Math.round(box.x + box.width);
    })
    .toBe(page.viewportSize()!.width);
  const { x, y, width, height } = (await drawer.boundingBox())!;
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width - 10, y + height / 2, { steps: 10 });
  await page.mouse.up();
  await expect(drawer).toHaveCount(0);
  await expect(settings).toBeFocused();
});
