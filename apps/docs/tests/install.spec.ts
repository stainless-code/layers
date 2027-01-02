import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { MANAGERS } from "../pages/_home/managers";
import { product } from "../product";
import { noGraphics } from "./object";

const home = `${product.base}/`;
const command = (page: Page) => page.locator("install-command").first();
const manager = (page: Page) =>
  command(page).getByLabel("Your package manager");
const framework = (page: Page) => command(page).getByLabel("Your framework");
const WIDTHS = [320, 360, 390, 600, 752, 768, 1024, 1279, 1280, 1440, 2560];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(noGraphics);
});

test("each package manager, with two frameworks: shown, copied, and nothing moves", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          document.documentElement.dataset.copied = text;
        },
      },
    });
  });
  await page.goto(home);
  await page.evaluate(() => document.fonts.ready);
  await expect(manager(page)).toHaveValue("npm");
  await expect(command(page).locator("[data-copy]")).toHaveAttribute(
    "data-copy",
    product.install,
  );
  const areas = () =>
    page.locator("install-command").evaluateAll((all) =>
      all.flatMap((one) =>
        [
          one,
          one.querySelector("[data-manager]")!,
          one.querySelector(".name")!,
          one.querySelector("button")!,
          one.nextElementSibling!,
        ].map((part) => {
          const { height, width, x, y } = part.getBoundingClientRect();
          return [x, y, width, height].map((value) => Math.round(value));
        }),
      ),
    );
  const problems: string[] = [];
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    const before = JSON.stringify(await areas());
    for (const name of MANAGERS)
      for (const kind of ["React", "Angular"]) {
        await manager(page).selectOption(name);
        await framework(page).selectOption(kind);
        const at = `${width}, ${name}, ${kind}`;
        if (JSON.stringify(await areas()) !== before)
          problems.push(`${at}: something moves`);
        const isCut = await page.locator("install-command").evaluateAll((all) =>
          all.some((one) => {
            const edge = one.querySelector("button")!.getBoundingClientRect();
            const text = document.createRange();
            return [...one.querySelectorAll(".adds, .name")].some((part) => {
              text.selectNodeContents(part);
              return [...text.getClientRects()].some(
                ({ right }) => right > edge.left + 1,
              );
            });
          }),
        );
        // The arrow of a picker takes 13 pixels at its end, and its text begins after 4.
        const isTight = await page
          .locator("install-command select")
          .evaluateAll((all) =>
            all.some((one) => {
              const pen = document.createElement("canvas").getContext("2d")!;
              const { font } = getComputedStyle(one);
              pen.font = font;
              const { selectedOptions } = one as HTMLSelectElement;
              const text = selectedOptions[0]!.textContent!.trim();
              return pen.measureText(text).width + 17 > one.clientWidth;
            }),
          );
        if (isTight) problems.push(`${at}: the arrow covers a letter`);
        if (isCut) problems.push(`${at}: cut off`);
      }
    if (
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      )
    )
      problems.push(`${width}: wider than the window`);
  }
  expect(problems).toEqual([]);

  for (const name of MANAGERS)
    for (const kind of ["React", "Angular"]) {
      await manager(page).selectOption(name);
      await framework(page).selectOption(kind);
      await command(page).getByRole("button").click();
      await expect(page.locator("html")).toHaveAttribute(
        "data-copied",
        `${name} ${name === "npm" ? "i" : "add"} @stainless-code/${kind.toLowerCase()}-layers`,
      );
    }
});

test("the docs open with the package manager of the home page, and the other way round", async ({
  page,
}) => {
  await page.goto(home);
  await manager(page).focus();
  await manager(page).selectOption("pnpm");
  await expect(page.getByLabel("Your package manager").last()).toHaveValue(
    "pnpm",
  );
  await page.goto(`${product.base}/ui/radix`);
  const tab = (name: string) =>
    page.getByRole("tab", { exact: true, name }).first();
  await expect(tab("pnpm")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText("pnpm add").first()).toBeVisible();
  await tab("bun").click();
  await page.goto(home);
  await expect(manager(page)).toHaveValue("bun");
  await expect(command(page).locator("[data-copy]")).toHaveAttribute(
    "data-copy",
    /^bun add @stainless-code/u,
  );
});
