import { expect, test } from "@playwright/test";

import { story } from "../pages/_signature";
import { project } from "../pages/_signature/loft/layout";
import { ROOMS, TOUR } from "../pages/_signature/loft/tour";
import { product } from "../product";
import { noGraphics, OUTLINE } from "./object";

const address = `${product.base}${story.href}`;

test("the maker's plate and the menu of the logo lead to the story", async ({
  page,
}) => {
  await page.goto(`${product.base}/`);
  await page.getByRole("link", { name: "Layers", exact: true }).first().click({
    button: "right",
  });
  await expect(
    page.getByRole("menuitem", { name: story.label }),
  ).toHaveAttribute("href", address);
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: story.label }).click();
  await expect(page).toHaveURL(new RegExp(`${address}$`, "u"));
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "The story",
  );
});

test("each chapter can be reached, and is marked", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(address);
  const marks = page.getByRole("navigation", { name: "Chapters" });
  for (const chapter of ["One person", "Your turn"]) {
    const mark = marks.getByRole("link", { name: chapter });
    await mark.click();
    await expect(mark).toHaveAttribute("aria-current", "step");
  }
});

test("the story can be read without a script", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(address);
  await expect(page.locator(".picture")).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Encyclopædia Britannica/u }),
  ).toHaveAttribute("href", /wikisource\.org/u);
  await context.close();
});

test("only these two pages load the 3D code", async ({ page }) => {
  const loaded: string[] = [];
  page.on("request", (request) => {
    if (/\/scene\.[^/]+\.js$/u.test(request.url())) loaded.push(page.url());
  });
  for (const route of ["/start/quickstart", "/roadmap", "/"]) {
    await page.goto(product.base + route);
    await page.waitForLoadState("networkidle");
  }
  expect(loaded).toEqual([expect.stringMatching(/\/layers\/?$/u)]);
});

test("no text of the story runs over the object", async ({ page }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(noGraphics);
  await page.goto(address);
  await page.evaluate(() => document.fonts.ready);
  const outline = OUTLINE.map((point) =>
    project(TOUR.start.view, ROOMS.aspect, point),
  );
  const problems: string[] = [];
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [961, 600],
    [961, 700],
    [1024, 768],
    [1088, 700],
    [1089, 600],
    [1100, 800],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [2560, 1100],
    [2560, 1440],
  ] as const) {
    await page.setViewportSize({ width, height });
    // The first and the last chapter have the view of the picture.
    for (const place of ["top", "end"] as const) {
      const found = await page.evaluate(
        ({ points, isEnd }) => {
          const chapter = document.querySelector(isEnd ? "#end" : "#start")!;
          const text = chapter.querySelector(".open")!;
          if (isEnd) text.scrollIntoView({ block: "center" });
          else scrollTo(0, 0);
          const box = document
            .querySelector(".picture")!
            .getBoundingClientRect();
          const isCard =
            getComputedStyle(text).backgroundColor !== "rgba(0, 0, 0, 0)";
          const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
          const letters: DOMRect[] = [];
          while (walker.nextNode()) {
            const range = document.createRange();
            range.selectNode(walker.currentNode);
            letters.push(...range.getClientRects());
          }
          // At the top a card stands below the object. Later it may pass in front of it.
          const areas = isCard
            ? isEnd
              ? []
              : [text.getBoundingClientRect()]
            : letters;
          const marks = document.querySelector(".story nav")!;
          if (!isEnd) areas.push(marks.getBoundingClientRect());
          return areas.some((area) =>
            points.some(({ x, y }) => {
              const left = box.left + x * box.width;
              const top = box.top + y * box.height;
              return (
                left > area.left &&
                left < area.right &&
                top > area.top &&
                top < area.bottom
              );
            }),
          );
        },
        { points: outline, isEnd: place === "end" },
      );
      if (found) problems.push(`${width}x${height}, ${place}`);
    }
  }
  expect(problems).toEqual([]);
});

test("the hint promises movement only where something moves", async ({
  page,
}) => {
  await page.addInitScript(noGraphics);
  await page.goto(address);
  await page.waitForLoadState("networkidle");
  await expect(page.locator(".hint")).toContainText("Scroll to read on.");
  await expect(page.getByText("The loft turns with you.")).toBeHidden();
});
