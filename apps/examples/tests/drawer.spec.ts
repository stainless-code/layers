import { expect, test } from "./example";

test("the answer comes at once, and the drawer slides out", async ({
  open,
  page,
}) => {
  await open("drawer");
  const filter = page.getByRole("button", { name: "Filter", exact: true });
  const drawer = page.getByRole("dialog", { name: "Filter" });
  const status = page.getByRole("status");

  await filter.click();
  await expect(drawer).toBeVisible();
  await page.waitForTimeout(300);
  const right = await drawer.evaluate(
    (element) => innerWidth - element.getBoundingClientRect().right,
  );
  expect(Math.abs(right)).toBeLessThan(2);

  // What the page looks like in the moment in which the answer is there.
  const leaving = page.evaluate(
    () =>
      new Promise<string>((resolve) => {
        const find = (root: ParentNode, selector: string): Element[] =>
          [...root.querySelectorAll("*")].flatMap((element) => [
            ...(element.matches(selector) ? [element] : []),
            ...(element.shadowRoot ? find(element.shadowRoot, selector) : []),
          ]);
        const look = (): void => {
          const text = find(document, "[role=status]")[0]?.textContent ?? "";
          if (text.includes("open tasks")) {
            const [dialog] = find(document, "dialog");
            resolve(dialog?.getAttribute("data-transition") ?? "gone");
          } else requestAnimationFrame(look);
        };
        look();
      }),
  );
  await drawer.getByRole("button", { name: "Open tasks" }).click();
  expect(await leaving).toBe("exiting");
  await expect(status).toHaveText("You see open tasks.");
  await expect(drawer).toHaveCount(0);
  await expect(filter).toBeFocused();

  await filter.click();
  await expect(drawer).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await expect(status).toHaveText("You see open tasks.");
});
