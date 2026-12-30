import { expect, test } from "./example";

// The comparison names their sizes, so they have to work.
test("the four programs of the comparison ask and answer", async ({
  open,
  page,
}) => {
  await open("compare");
  for (const name of [
    "layers",
    "react-call",
    "nice-modal-react",
    "overlay-kit",
  ]) {
    const answer = page.getByLabel(`Answer of ${name}`);
    await page.getByRole("button", { name }).click();
    await page
      .getByRole("dialog", { name: `${name}?` })
      .getByRole("button", { name: "Delete" })
      .click();
    await expect(answer).toHaveText("true");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await page.getByRole("button", { name }).click();
    await page.getByRole("button", { name: "Keep it" }).click();
    await expect(answer).toHaveText("false");
  }
});
