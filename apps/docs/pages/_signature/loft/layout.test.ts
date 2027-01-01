import { expect, test } from "bun:test";
import { join } from "node:path";

import sharp from "sharp";

import { ARMS, ASPECT, FOOT, HOME, project } from "./layout";
import { ROOMS, TOUR } from "./tour";

test("the whole frame is inside its box, with air around it", () => {
  for (const [view, aspect] of [
    [HOME, ASPECT],
    [TOUR.start.view, ROOMS.aspect],
  ] as const) {
    for (const point of [...FOOT, ...ARMS]) {
      const { x, y } = project(view, aspect, point);
      const where = `${point} is at ${x.toFixed(3)}, ${y.toFixed(3)}`;
      expect(Math.min(x, 1 - x, y, 1 - y), where).toBeGreaterThan(0.01);
    }
  }
});

/** What is drawn at the edge is cut there: the shadow has to end before. */
test("nothing is drawn at the edges of a picture, no shadow either", async () => {
  for (const name of [
    "still-light",
    "still-dark",
    "story-light",
    "story-dark",
  ]) {
    const { data, info } = await sharp(
      join(import.meta.dirname, `${name}.webp`),
    )
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const { width, height, channels } = info;
    const alphaAt = (x: number, y: number): number =>
      data[(y * width + x) * channels + 3]!;
    let most = 0;
    for (const inset of [0, 1, 2]) {
      for (let x = 0; x < width; x++)
        most = Math.max(
          most,
          alphaAt(x, inset),
          alphaAt(x, height - 1 - inset),
        );
      for (let y = 0; y < height; y++)
        most = Math.max(most, alphaAt(inset, y), alphaAt(width - 1 - inset, y));
    }
    expect(most, name).toBeLessThan(4);
  }
});
