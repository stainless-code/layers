import { expect, test } from "./example";

test.beforeEach(({ open }) => open("ask-before-closing"));

test("asks only when something has changed", async ({ page }) => {
  const status = page.getByRole("status");
  const form = page.getByRole("dialog", { name: "Change your name" });
  const question = page.getByRole("dialog", {
    name: "Throw away the new name?",
  });
  const field = form.getByLabel("Name");
  const change = page.getByRole("button", { name: "Change name" });

  await change.click();
  await expect(field).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(form).toHaveCount(0);

  await change.click();
  await field.fill("Grace");
  await page.keyboard.press("Escape");
  await expect(question).toBeVisible();

  // Escape answers the question with no, and the form is as it was.
  await page.keyboard.press("Escape");
  await expect(question).toHaveCount(0);
  await expect(field).toHaveValue("Grace");
  await expect(field).toBeFocused();

  // Escape again and again, without a click between: nothing gets lost.
  for (const name of [question, form, question, form]) {
    await page.keyboard.press("Escape");
    await expect(name).toBeVisible();
  }
  await expect(question).toHaveCount(0);

  await form.getByRole("button", { name: "Close" }).click();
  await question.getByRole("button", { name: "Throw away" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(status).toHaveText("Your name is Ada.");
  await expect(change).toBeFocused();
});

test("saving doesn't ask", async ({ page }) => {
  await page.getByRole("button", { name: "Change name" }).click();
  await page.getByRole("textbox").fill("Grace");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveText("Your name is Grace.");
});
