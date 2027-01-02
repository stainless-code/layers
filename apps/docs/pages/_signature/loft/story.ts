/** Turns the object while you scroll through its story. */
import { openWhenIdle } from "./open";
import { positionOf } from "./place";
import type { Frame } from "./scene";
import { BESIDE, between, fitTo, TOUR } from "./tour";
import type { Chapter, Stop } from "./tour";

const smooth = (share: number) => share * share * (3 - 2 * share);

export const startStory = (page: HTMLElement): (() => void) => {
  const canvas = page.querySelector("canvas")!;
  const chapters = [...page.querySelectorAll<HTMLElement>("[data-chapter]")];
  const marks = [...page.querySelectorAll<HTMLElement>("[data-mark]")];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const stopping = new AbortController();
  const { signal } = stopping;
  const stopOf = (index: number): Stop =>
    TOUR[chapters[index]!.dataset.chapter as Chapter];

  let frame: Frame | undefined;
  let waiting = 0;
  let shown = -1;

  const position = (): number => {
    const middle = innerHeight * (innerWidth >= BESIDE ? 0.5 : 0.74);
    return positionOf(
      chapters.map((chapter) => {
        const text = chapter.firstElementChild!.getBoundingClientRect();
        return text.top + text.height / 2 - middle;
      }),
    );
  };
  const placeAt = (at: number): ReturnType<typeof fitTo> => {
    const index = Math.min(Math.floor(at), chapters.length - 1);
    const way = Math.min(Math.max((at - index - 0.18) / 0.64, 0), 1);
    const share = calm.matches ? Math.round(way) : smooth(way);
    const to = stopOf(Math.min(index + 1, chapters.length - 1));
    const view = between(stopOf(index).view, to.view, share);
    return fitTo(view, canvas.clientWidth, canvas.clientHeight);
  };

  const follow = (): void => {
    waiting = 0;
    const at = position();
    const now = Math.round(at);
    marks.forEach((mark, order) => {
      mark.toggleAttribute("data-on", order <= now);
      if (order === now) mark.setAttribute("aria-current", "step");
      else mark.removeAttribute("aria-current");
    });
    if (!frame) return;
    if (now !== shown) {
      shown = now;
      frame.show(stopOf(now).stand, { isCalm: calm.matches });
    }
    const { view, shift } = placeAt(at);
    frame.look(view, shift);
  };
  const ask = (): void => {
    if (waiting === 0) waiting = requestAnimationFrame(follow);
  };
  addEventListener("scroll", ask, { passive: true, signal });
  addEventListener("resize", ask, { signal });
  ask();

  const lost = (): void => {
    frame = undefined;
    page.removeAttribute("data-drawn");
  };
  void openWhenIdle(
    canvas,
    signal,
    () => {
      shown = Math.round(position());
      return { stand: stopOf(shown).stand, view: placeAt(position()).view };
    },
    lost,
  )
    .then((opened) => {
      if (!opened) return;
      frame = opened;
      follow();
      frame.draw();
      page.setAttribute("data-drawn", "");
    })
    .catch(lost);

  return () => {
    stopping.abort();
    cancelAnimationFrame(waiting);
    frame?.dispose();
    frame = undefined;
  };
};
