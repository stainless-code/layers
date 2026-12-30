import { expect, test } from "./example";

test("one toast follows the upload", async ({ open, page }) => {
  await open("progress");
  const bar = page.getByRole("progressbar", { name: /photo\.jpg/u });
  const upload = page.getByRole("button", { name: "Upload a photo" });
  await upload.click();
  await expect(bar).toHaveCount(1);
  await bar.evaluate((element: HTMLProgressElement) => {
    element.dataset.first = "";
  });
  const percent = () =>
    bar.evaluate((element: HTMLProgressElement) => element.value);
  await expect.poll(percent, { intervals: [50] }).toBeGreaterThanOrEqual(30);
  await expect(bar).toHaveAttribute("data-first");
  await expect(page.getByRole("status")).toHaveText("The photo is there.");
  await expect(bar).toHaveCount(0);
});

test("with the keyboard, the focus stays where it is", async ({
  open,
  page,
}) => {
  await open("progress");
  const upload = page.getByRole("button", { name: "Upload a photo" });
  await upload.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("progressbar")).toHaveCount(1);
  await expect(upload).toBeFocused();
  await expect(page.getByRole("status")).toHaveText("The photo is there.");
  await expect(upload).toBeFocused();
});
