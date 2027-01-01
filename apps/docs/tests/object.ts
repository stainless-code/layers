/** What the tests of the home page and of the story share. */
import type { Page } from "@playwright/test";

import { ARMS, FOOT } from "../pages/_signature/loft/layout";
import type { Point } from "../pages/_signature/loft/layout";

/** Brave, Chrome without a graphics card and some phones get no canvas that draws fast. */
export const noGraphics = (): void => {
  const { getContext } = HTMLCanvasElement.prototype;
  HTMLCanvasElement.prototype.getContext = function (
    this: HTMLCanvasElement,
    kind: string,
    options?: unknown,
  ) {
    return kind.startsWith("webgl")
      ? null
      : Reflect.apply(getContext, this, [kind, options]);
  } as HTMLCanvasElement["getContext"];
};

/** The processor may draw here, so that a test sees the object on every computer. */
export const anyGraphics = (): void => {
  const { getContext } = HTMLCanvasElement.prototype;
  HTMLCanvasElement.prototype.getContext = function (
    this: HTMLCanvasElement,
    kind: string,
    options?: object,
  ) {
    const all = { ...options, failIfMajorPerformanceCaveat: false };
    const context = Reflect.apply(getContext, this, [kind, all]);
    if (!(context instanceof WebGL2RenderingContext)) return context;
    // The name of the graphics card stays unknown.
    const { getExtension } = context;
    context.getExtension = ((name: string) =>
      name === "WEBGL_debug_renderer_info"
        ? null
        : Reflect.apply(getExtension, context, [
            name,
          ])) as typeof context.getExtension;
    return context;
  } as HTMLCanvasElement["getContext"];
};

/** Counts what is drawn, and keeps every context, so that a test can ask about them. */
export const watchGraphics = (): void => {
  const seen = { draws: 0, contexts: new Set<WebGL2RenderingContext>() };
  Object.assign(window, { seen });
  const { prototype } = WebGL2RenderingContext;
  for (const name of [
    "drawArrays",
    "drawElements",
    "drawElementsInstanced",
  ] as const) {
    const draw = prototype[name] as (...all: unknown[]) => void;
    Object.assign(prototype, {
      [name](this: WebGL2RenderingContext, ...all: unknown[]) {
        seen.draws += 1;
        seen.contexts.add(this);
        Reflect.apply(draw, this, all);
      },
    });
  }
};

interface Seen {
  seen: { draws: number; contexts: Set<WebGL2RenderingContext> };
}
export const drawsOf = (page: Page): Promise<number> =>
  page.evaluate(() => (window as unknown as Seen).seen.draws);
/** How many contexts have drawn, and how many of them are still there. */
export const contextsOf = (
  page: Page,
): Promise<{ all: number; alive: number }> =>
  page.evaluate(() => {
    const all = [...(window as unknown as Seen).seen.contexts];
    return {
      all: all.length,
      alive: all.filter((context) => !context.isContextLost()).length,
    };
  });

/** Draws again and again until two pictures are the same. */
export const atRest = async (page: Page): Promise<number> => {
  let before = -1;
  let now = await drawsOf(page);
  while (now !== before) {
    before = now;
    await page.waitForTimeout(700);
    now = await drawsOf(page);
  }
  return now;
};

/** The foot with its posts, the beam with its wheels, and the weights in every place. */
export const OUTLINE: readonly Point[] = [...FOOT, ...ARMS];
