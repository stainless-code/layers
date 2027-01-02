import { expect, test } from "./example";

test("a menu at its button gives back what somebody chose", async ({
  open,
  page,
}) => {
  await open("menu");
  const button = page.getByRole("button", { name: "Actions" });
  const menu = page.getByRole("menu");
  const status = page.getByRole("status");

  await button.click();
  await expect(menu).toBeVisible();
  const at = (await button.boundingBox())!;
  const below = (await menu.boundingBox())!;
  expect(below.x).toBeCloseTo(at.x, 0);
  expect(below.y).toBeCloseTo(at.y + at.height, 0);

  await page.getByRole("menuitem", { name: "Copy" }).click();
  await expect(status).toHaveText("You chose Copy.");
  await expect(menu).toHaveCount(0);
  await expect(button).toBeFocused();

  // A second click on the button closes it, and so does a click somewhere else.
  await button.click();
  await expect(menu).toBeVisible();
  await button.click();
  await expect(menu).toHaveCount(0);
  await expect(status).toHaveText("You closed the menu.");
  await button.click();
  await expect(menu).toBeVisible();
  await page.mouse.click(600, 400);
  await expect(menu).toHaveCount(0);
});

test("the keyboard is enough for a menu", async ({ open, page }) => {
  await open("menu");
  const button = page.getByRole("button", { name: "Actions" });
  const menu = page.getByRole("menu");
  const status = page.getByRole("status");
  const item = (name: string) => page.getByRole("menuitem", { name });

  await button.press("Enter");
  await expect(item("Rename")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(item("Copy")).toBeFocused();
  await page.keyboard.press("End");
  await expect(item("Delete")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(item("Rename")).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(item("Delete")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(status).toHaveText("You chose Delete.");
  await expect(menu).toHaveCount(0);
  await expect(button).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(item("Rename")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(status).toHaveText("You closed the menu.");
  await expect(menu).toHaveCount(0);
  await expect(button).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(item("Rename")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(menu).toHaveCount(0);
});

test("a menu goes with its button, and finds room above it", async ({
  open,
  page,
}) => {
  await open("menu");
  const button = page.getByRole("button", { name: "Actions" });
  const menu = page.getByRole("menu");
  await page.evaluate(() => {
    document.body.style.paddingBlock = `${innerHeight - 60}px 2000px`;
  });
  await button.click();
  await expect(menu).toBeVisible();
  const above = async () => {
    const box = (await menu.boundingBox())!;
    return box.y + box.height - (await button.boundingBox())!.y;
  };
  await expect.poll(above).toBeCloseTo(0, 0);

  const before = (await button.boundingBox())!.y;
  await page.mouse.wheel(0, 300);
  await expect
    .poll(async () => (await button.boundingBox())!.y)
    .toBeCloseTo(before - 300, 0);
  await expect.poll(above).toBeCloseTo(0, 0);
});

test("in a dialog, Escape closes the menu first", async ({ open, page }) => {
  await open("menu-in-dialog");
  await page.getByRole("button", { name: "Open the report" }).click();
  const dialog = page.getByRole("dialog", { name: "Report" });
  const button = dialog.getByRole("button", { name: "Actions" });
  const menu = page.getByRole("menu");

  await button.click();
  await menu.getByRole("menuitem", { name: "Copy" }).click();
  await expect(page.getByRole("status")).toHaveText("You chose Copy.");
  await expect(button).toBeFocused();

  await button.press("Enter");
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await expect(button).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});
