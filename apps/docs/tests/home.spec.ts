import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import sharp from "sharp";

import { ASPECT, HOME, project } from "../pages/_signature/loft/layout";
import { product } from "../product";
import {
  anyGraphics,
  atRest,
  contextsOf,
  drawsOf,
  noGraphics,
  OUTLINE,
  watchGraphics,
} from "./object";

const home = `${product.base}/`;
const stateOf = (page: Page, file: string) =>
  page.getByRole("button", { name: new RegExp(`^${file}`, "u") }).locator("em");
const key = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

for (const [name, viewport] of [
  ["desktop", { width: 1440, height: 900 }],
  ["phone", { width: 390, height: 844 }],
] as const) {
  test.describe(name, () => {
    test.use({ viewport });

    test("each answer goes back to its line, and then the next one asks", async ({
      page,
    }) => {
      await page.addInitScript(noGraphics);
      await page.goto(home);
      await expect(stateOf(page, "session.ts")).toHaveText("in line");
      await key(page, "Keep").click();
      await expect(stateOf(page, "files.ts")).toHaveText("= false");
      await expect(page.locator("[data-big]")).toHaveText("Who is it?");
      await key(page, "I’m Ada").click();
      await expect(stateOf(page, "session.ts")).toHaveText('= "Ada"');
      await expect(stateOf(page, "files.ts")).toHaveText("= false");
      await expect(page.locator("[data-big]")).toHaveText("Run a line");
    });
  });
}

test("one goes by itself, one changes, and the question stays", async ({
  page,
}) => {
  await page.addInitScript(noGraphics);
  await page.goto(home);
  const upload = stateOf(page, "upload.ts");
  // Any line starts the clocks. This one is open already.
  await page.getByRole("button", { name: /^files\.ts/u }).click();
  await expect(upload).not.toHaveText("35 %");
  await expect(stateOf(page, "save.ts")).toHaveText("open");
  await expect(stateOf(page, "save.ts")).toHaveText("run", { timeout: 8000 });
  await expect(page.locator("[data-seen]")).toHaveText(
    "Open: remove, upload. In line: login.",
  );
  await expect(stateOf(page, "files.ts")).toHaveText("waits");
  await key(page, "Stop upload").click();
  await expect(upload).toHaveText("run");
  await upload.click();
  await expect(upload).toHaveText(/^[1-9] %$/u);
});

test("with less motion, nothing changes before you press something", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(home);
  await page.waitForTimeout(6500);
  await expect(stateOf(page, "save.ts")).toHaveText("open");
  await expect(stateOf(page, "upload.ts")).toHaveText("35 %");
  await expect(stateOf(page, "files.ts")).toHaveText("waits");
});

test("the keyboard gives every answer, and keeps its place", async ({
  page,
}) => {
  await page.addInitScript(noGraphics);
  await page.goto(home);
  const status = page.getByRole("status").first();
  await key(page, "Stop upload").press("Enter");
  await expect(key(page, "Delete")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(status).toContainText("files.ts got true.");
  await expect(status).toContainText("Who is it? session.ts waits.");
  await expect(key(page, "I’m Ada")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(status).toContainText('session.ts got "Ada".');
  await expect(key(page, "Start again")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(stateOf(page, "session.ts")).toHaveText("in line");
});

test("says what is open without a script", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(home);
  await expect(page.locator("[data-still]")).toBeVisible();
  await expect(page.getByText("Open: saved, remove, upload.")).toBeVisible();
  await expect(page.locator("[data-yes]")).toBeHidden();
  await context.close();
});

test("without graphics, the picture stays as long as it is true, and then words come", async ({
  page,
}) => {
  await page.addInitScript(noGraphics);
  await page.goto(home);
  await page.waitForLoadState("networkidle");
  const facts = page.locator(".facts");
  await expect(page.locator("[data-still]")).toBeVisible();
  await key(page, "Delete").click();
  await expect(page.locator("[data-still]")).toBeHidden();
  const question = facts.getByRole("listitem").filter({ hasText: "3 files" });
  await expect(question).toContainText("up in the loft");
  await expect(
    facts.getByRole("listitem").filter({ hasText: "Sign in" }),
  ).toContainText("down over the page");
  await expect(facts).toContainText("const ok = true");
  await expect(facts).toBeInViewport({ ratio: 0.9 });
  await key(page, "Start again").click();
  await expect(facts).toContainText("const ok = await remove.open()");
});

test("nothing covers the object, at any width", async ({ page }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(noGraphics);
  await page.goto(`${product.base}/`);
  await page.evaluate(() => document.fonts.ready);
  const problems: string[] = [];
  for (const [width, height] of [
    [320, 568],
    [360, 740],
    [390, 844],
    [430, 932],
    [600, 900],
    [768, 1024],
    [1024, 768],
    [1180, 820],
    [1279, 800],
    [1280, 720],
    [1280, 1000],
    [1366, 768],
    [1440, 900],
    [1440, 1100],
    [1440, 1600],
    [1280, 1400],
    [820, 1180],
    [390, 1200],
    [1680, 1050],
    [1920, 1080],
    [2560, 1100],
    [2560, 1440],
  ] as const) {
    await page.setViewportSize({ width, height });
    const at = `${width}x${height}`;
    const places = OUTLINE.map((point) => project(HOME, ASPECT, point));
    const found = await page.evaluate((outline) => {
      const box = document.querySelector("[data-box]")!.getBoundingClientRect();
      const screen = document
        .querySelector("[data-stage]")!
        .getBoundingClientRect();
      const others = [
        ...document.querySelectorAll(
          ".desk > *, .words > *, .start > *, .maker, header a, header button",
        ),
      ]
        .flatMap((other) => {
          // A heading is as wide as its letters, not as its place.
          const areas = [other, ...other.querySelectorAll("*")]
            .flatMap(({ childNodes }) => [...childNodes])
            .filter(({ nodeType }) => nodeType === Node.TEXT_NODE)
            .flatMap((text) => {
              const letters = document.createRange();
              letters.selectNode(text);
              return [...letters.getClientRects()];
            });
          if (!other.matches("h1")) areas.push(other.getBoundingClientRect());
          const name = other.className || other.tagName;
          return areas.map((area) => ({ area, name }));
        })
        .filter(({ area }) => area.width > 2);
      const points = outline.map(({ x, y }) => ({
        x: box.left + x * box.width,
        y: box.top + y * box.height,
      }));
      return {
        width: box.width,
        covered: others
          .filter(({ area }) =>
            points.some(
              ({ x, y }) =>
                x > area.left &&
                x < area.right &&
                y > area.top &&
                y < area.bottom,
            ),
          )
          .map(({ name }) => String(name)),
        outside: points.some(({ x }) => x < 0 || x > innerWidth),
        // The edges of the canvas and of the first screen cut what goes over them.
        cut: points.some(
          ({ x, y }) =>
            x < box.left ||
            x > box.right ||
            y < Math.max(box.top, screen.top) ||
            y > Math.min(box.bottom, screen.bottom),
        ),
        aspect: box.width / box.height,
        scrolls: document.documentElement.scrollWidth > innerWidth,
      };
    }, places);
    if (found.covered.length > 0) problems.push(`${at}: ${found.covered}`);
    if (found.cut) problems.push(`${at}: cut off`);
    if (Math.abs(found.aspect - ASPECT) > 0.01)
      problems.push(`${at}: the box has another shape than the picture`);
    if (found.outside) problems.push(`${at}: outside of the window`);
    if (found.scrolls) problems.push(`${at}: wider than the window`);
    if (found.width < Math.min(width, 440) * 0.9)
      problems.push(`${at}: only ${found.width} wide`);
  }
  expect(problems).toEqual([]);
});

test("without graphics, the words in the frame are whole and uncovered, at any width", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(noGraphics);
  await page.goto(home);
  await page.getByRole("button", { name: /^upload\.ts/u }).click();
  await key(page, "Delete").click();
  await expect(page.locator("[data-stage]")).toHaveAttribute(
    "data-shows",
    "facts",
  );
  const problems: string[] = [];
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [600, 900],
    [768, 1024],
    [1024, 768],
    [1279, 800],
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1440, 1600],
    [1920, 1080],
    [2560, 1440],
  ] as const) {
    await page.setViewportSize({ width, height });
    const found = await page.evaluate(() => {
      const areaOf = (one: Element) => one.getBoundingClientRect();
      const meets = (a: DOMRect, b: DOMRect) =>
        a.left < b.right - 1 &&
        b.left < a.right - 1 &&
        a.top < b.bottom - 1 &&
        b.top < a.bottom - 1;
      const frame = document.querySelector(".facts")!;
      const own = [...frame.querySelectorAll("ul, li, code")];
      const parts = own.filter((one) => !one.matches("ul"));
      const others = document.querySelectorAll(
        ".desk > *, .words > *, .start > *, .maker, header",
      );
      const wrong: string[] = [];
      for (const one of own) {
        const area = areaOf(one);
        for (const other of others)
          if (meets(area, areaOf(other)))
            wrong.push(
              `${other.className || other.tagName} covers ${one.textContent?.trim().slice(0, 20)}`,
            );
        if (
          one.scrollWidth > one.clientWidth + 1 ||
          one.scrollHeight > one.clientHeight + 1
        )
          wrong.push(`${one.textContent?.trim().slice(0, 20)} doesn’t fit`);
      }
      parts.forEach((one, index) => {
        for (const other of parts.slice(index + 1))
          if (meets(areaOf(one), areaOf(other)))
            wrong.push("two of them overlap");
      });
      return wrong;
    });
    problems.push(...found.map((problem) => `${width}x${height}: ${problem}`));
  }
  expect(problems).toEqual([]);
});

/**
 * With the object in 3D. Where the processor draws it, a single picture can take seconds, so
 * the window is small and each step has time.
 */
const openDrawn = async (page: Page): Promise<void> => {
  page.setDefaultTimeout(30_000);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(anyGraphics);
  await page.addInitScript(watchGraphics);
  await page.goto(home);
  await expect(page.locator("[data-stage]")).toHaveAttribute(
    "data-shows",
    "frame",
    { timeout: 60_000 },
  );
};

test("an answer moves the object, and a line that is open already doesn't", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const problems: string[] = [];
  page.on("pageerror", ({ message }) => problems.push(message));
  await openDrawn(page);
  await expect(page.locator("[data-still]")).toBeHidden({ timeout: 30_000 });
  const canvas = page.locator("[data-stage] canvas");
  const picture = async () => {
    await atRest(page);
    await canvas.evaluate((one) =>
      one.scrollIntoView({ behavior: "instant", block: "center" }),
    );
    return sharp(await canvas.screenshot())
      .greyscale()
      .raw()
      .toBuffer();
  };
  /** How many points are clearly another shade. The last shadow fades by one or two. */
  const changes = (one: Buffer, other: Buffer): number =>
    one.filter((shade, index) => Math.abs(shade - other[index]!) > 24).length;
  // The upload would change the picture all the time.
  await key(page, "Stop upload").click();
  await expect(stateOf(page, "upload.ts")).toHaveText("run");
  await expect(stateOf(page, "save.ts")).toHaveText("run", { timeout: 30_000 });
  const before = await picture();
  await page.getByRole("button", { name: /^files\.ts/u }).click();
  expect(changes(await picture(), before), "open already").toBeLessThan(20);
  await key(page, "Delete").click();
  // The next question comes when the first one has left, and that waits for the drawing.
  await expect(page.locator("[data-big]")).toHaveText("Who is it?", {
    timeout: 30_000,
  });
  expect(changes(await picture(), before), "answered").toBeGreaterThan(400);
  expect(problems).toEqual([]);
});

test("nothing is drawn out of sight", async ({ page }) => {
  test.setTimeout(180_000);
  await openDrawn(page);
  await page.evaluate(() => scrollTo({ top: 3000, behavior: "instant" }));
  await page.waitForTimeout(800);
  const draws = await drawsOf(page);
  await page.waitForTimeout(1500);
  expect(await drawsOf(page), "out of sight").toBe(draws);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect
    .poll(() => drawsOf(page), { timeout: 20_000 })
    .toBeGreaterThan(draws);
});

test("everything is given back when you leave the page", async ({ page }) => {
  test.setTimeout(180_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openDrawn(page);
  expect((await contextsOf(page)).alive).toBe(1);
  await page.getByRole("link", { name: "Read the docs" }).first().click();
  await expect(page).toHaveURL(/introduction$/u);
  await expect.poll(async () => (await contextsOf(page)).alive).toBe(0);
});

test("a key that is pressed before the script arrives still counts", async ({
  page,
}) => {
  let release = (): void => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.addInitScript(noGraphics);
  await page.route(/Stage\.astro.*\.js$/u, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto(home, { waitUntil: "commit" });
  await key(page, "Keep").click();
  await expect(stateOf(page, "files.ts")).toHaveText("waits");
  release();
  await expect(stateOf(page, "files.ts")).toHaveText("= false");
});

test("on a phone, the four lines are on the first screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(noGraphics);
  await page.goto(home);
  await expect(page.locator(".lines")).toBeInViewport({ ratio: 1 });
});

test("the focus goes down the page on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(noGraphics);
  await page.goto(home);
  const heights = await page
    .locator("[data-stage] :is(a, button):visible")
    .evaluateAll((all) =>
      all.map((one) => Math.round(one.getBoundingClientRect().top / 8)),
    );
  expect(heights.length).toBeGreaterThan(8);
  expect(heights).toEqual(heights.toSorted((a, b) => a - b));
});

test("a screen reader hears the question first, and where each thing hangs", async ({
  page,
}) => {
  await page.addInitScript(noGraphics);
  await page.goto(home);
  const stage = page.locator("[data-stage]");
  const text = (await stage.innerText()).replaceAll(/\s+/gu, " ");
  expect(text.indexOf("Can I open it")).toBeLessThan(
    text.indexOf("a tall steel frame"),
  );
  await expect(stage.locator("[data-piece]")).toHaveText([
    /Saved\s+down over the page/u,
    /Delete 3 files\?\s+down over the page/u,
    /35 percent\s+down over the page/u,
    /Sign in\s+ready, in line/u,
  ]);
  await expect(
    page.getByRole("button", {
      name: "save.ts Opens it and goes on saved.open() open",
    }),
  ).toBeVisible();
});
