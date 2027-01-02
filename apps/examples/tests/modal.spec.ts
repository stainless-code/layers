import { expect, test } from "./example";

test("the page for Alpine answers in each way of closing", async ({
  open,
  page,
}, { project }) => {
  test.skip(project.name !== "alpine", "the others have their own file");
  await open("modal");
  const ask = page.getByRole("button", { name: "Ask" });
  const dialog = page.getByRole("dialog", { name: "Are you sure?" });
  const status = page.getByRole("status");

  await ask.click();
  await page.getByRole("button", { name: "Yes" }).click();
  await expect(status).toHaveText("Yes.");
  await expect(ask).toBeFocused();

  await ask.click();
  await page.keyboard.press("Escape");
  await expect(status).toHaveText("No.");

  await ask.click();
  await dialog.evaluate((element: HTMLDialogElement) => element.close());
  await expect(dialog).toHaveCount(0);
});
