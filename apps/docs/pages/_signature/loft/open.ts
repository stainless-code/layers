/** Loads the object in 3D when the page has nothing else to do. */
import type { View } from "./layout";
import type { Stand } from "./model";
import type { Frame } from "./scene";

/** After everything else is loaded and painted, the picture of the object too. */
const idle = (): Promise<void> =>
  new Promise((resolve) => {
    const rest = (): void => {
      requestAnimationFrame(() =>
        setTimeout(() => {
          if ("requestIdleCallback" in window)
            requestIdleCallback(() => resolve(), { timeout: 2000 });
          else resolve();
        }, 120),
      );
    };
    if (document.readyState === "complete") rest();
    else addEventListener("load", rest, { once: true });
  });

/** The names of the fonts of the page, once they are there. */
const fontsOf = async (): Promise<{ body: string; mono: string }> => {
  const style = getComputedStyle(document.documentElement);
  const body = style.getPropertyValue("--blume-font-body").trim();
  const mono = style.getPropertyValue("--blume-font-mono").trim();
  await Promise.allSettled([
    document.fonts.load(`800 20px ${body}`),
    document.fonts.load(`700 20px ${mono}`),
  ]);
  return { body: body || "sans-serif", mono: mono || "monospace" };
};

/** Nothing when it is no longer wanted, or when this browser can't draw it well. */
export const openWhenIdle = async (
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  now: () => { stand: Stand; view: View },
  onLost: () => void,
): Promise<Frame | undefined> => {
  await idle();
  if (signal.aborted) return;
  const { hasGraphics, openFrame } = await import("./scene");
  if (signal.aborted || !hasGraphics()) return;
  const fonts = await fontsOf();
  if (signal.aborted) return;
  const { stand, view } = now();
  const frame = await openFrame(canvas, fonts, stand, view, onLost);
  if (!signal.aborted) return frame;
  frame.dispose();
};
