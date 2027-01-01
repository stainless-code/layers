/** Runs the four lines, and shows what Layers holds: on the object, and in words. */
import { createCues, CUES, settled } from "../../_home/cues";
import type { Cues, CueState } from "../../_home/cues";
import { HOME } from "./layout";
import type { Height, Stand } from "./model";
import { openWhenIdle } from "./open";
import type { Frame } from "./scene";
import { lineOf, standOf, wordsFor } from "./stand";

/** When nobody has touched anything, one answer is given to show what happens then. */
const DEMONSTRATE = 7000;
/** So long the answer lies on the plate before it goes up. */
const DROP = 620;

const TITLES = { 1: "Delete 3 files?", 3: "Who is it?" } as const;

export function startStage(stage: HTMLElement): () => void {
  const find = <T extends HTMLElement>(selector: string): T =>
    stage.querySelector<T>(selector)!;
  const canvas = find<HTMLCanvasElement>("canvas");
  const box = find("[data-box]");
  const rows = [...stage.querySelectorAll<HTMLElement>("[data-cue]")];
  const facts = [...stage.querySelectorAll<HTMLElement>("[data-piece]")];
  const yes = find("[data-yes]");
  const no = find("[data-no]");
  const stopKey = find("[data-stop]");
  const again = find("[data-again]");
  const keys = [yes, no, stopKey, again];
  const stopping = new AbortController();
  const { signal } = stopping;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = matchMedia("(max-width: 79.99rem)");

  let cues: Cues;
  let frame: Frame | undefined;
  /** The line that stands on the object. */
  let last = 1;
  let answer: string | undefined;
  /** Is anything else than in the picture? */
  let isMoved = false;
  let isPlanned = false;
  let isSeen = false;
  let isTouched = false;
  let isGoing = false;
  /** Went to "Start again" only because the other keys were gone. */
  let isParked = false;
  let timers: number[] = [];
  let heard: readonly CueState[] = [];

  const later = (wait: number, run: () => void): void => {
    timers.push(window.setTimeout(run, wait));
  };
  const say = (text: string): void => {
    find("[data-say]").textContent = text;
  };
  /** The question that is open: the second line or the fourth. */
  const asking = (): 1 | 3 | undefined => {
    const { states } = cues;
    if (states[1]!.is === "open") return 1;
    return states[3]!.is === "open" ? 3 : undefined;
  };
  const stand = (): Stand => standOf(cues.states, last, answer);

  const writeKeys = (): void => {
    const open = asking();
    const focused = keys.find((key) => key === document.activeElement);
    yes.hidden = no.hidden = open === undefined;
    yes.textContent = open === 3 ? "I’m Ada" : "Delete";
    no.textContent = open === 3 ? "Not now" : "Keep";
    stopKey.hidden = cues.states[2]!.is !== "open";
    if (!focused) return;
    // The keys change with every question. The focus stays with them.
    const first = keys.find((key) => !key.hidden)!;
    if (focused.hidden || (isParked && first !== again)) {
      isParked = first === again;
      first.focus({ preventScroll: true });
    }
  };

  const write = (): void => {
    const { states, seen } = cues;
    states.forEach((state, index) => {
      const row = rows[index]!;
      row.dataset.is = state.got ? "got" : state.is;
      row.toggleAttribute("data-last", index === last);
      row.querySelector("[data-state]")!.textContent = wordsFor(state, index);
      const fact = facts[index]!;
      const { hangs } = stand();
      fact.dataset.hangs = hangs[index] satisfies Height | undefined;
      fact.querySelector("[data-says]")!.textContent =
        index === 2 ? `${state.percent} percent` : CUES[index]!.says;
      fact.querySelector("[data-where]")!.textContent = {
        up: "up in the loft",
        ready: "ready, in line",
        down: "down over the page",
      }[hangs[index]!];
    });
    const open = asking();
    find("[data-big]").textContent = open ? TITLES[open] : "Run a line";
    find("[data-small]").textContent = open
      ? `${CUES[open]!.file} waits`
      : "Press one above";
    find("[data-seen]").textContent = [
      seen.open.length > 0
        ? `Open: ${seen.open.join(", ")}.`
        : "Nothing is open.",
      seen.inLine.length > 0 ? `In line: ${seen.inLine.join(", ")}.` : "",
    ]
      .filter(Boolean)
      .join(" ");
    const { code, value = "" } = lineOf(states, last);
    find("[data-line]").textContent = code + value;
    writeKeys();
    stage.dataset.shows = frame ? "frame" : isMoved ? "facts" : "picture";
  };

  /** Only what a listener can't know from the button that was pressed. */
  const tell = (): void => {
    const { states } = cues;
    for (const line of [1, 3] as const) {
      const now = states[line]!;
      const before = heard[line];
      if (now.got && now.got !== before?.got)
        say(
          `${CUES[line]!.file} got ${settled(CUES[line]!, now.got.value)[1]}.`,
        );
      else if (now.is === "open" && before && before.is !== "open")
        say(`${TITLES[line]} ${CUES[line]!.file} waits.`);
    }
    heard = states;
  };

  const draw = (): void => {
    isPlanned = false;
    if (signal.aborted) return;
    if (cues.states[1]!.is === "closed") answer = undefined;
    tell();
    write();
    frame?.show(stand(), { isCalm: calm.matches });
  };
  /** Changes of one moment are drawn once. */
  const plan = (): void => {
    isMoved = true;
    if (isPlanned) return;
    isPlanned = true;
    queueMicrotask(draw);
  };

  const begin = (): void => {
    for (const timer of timers) clearTimeout(timer);
    timers = [];
    cues?.end();
    cues = createCues(plan);
    last = 1;
    answer = undefined;
    isMoved = false;
    isGoing = false;
    heard = cues.states;
    write();
    frame?.show(stand(), { isCalm: calm.matches });
  };
  const go = (): void => {
    if (isGoing) return;
    isGoing = true;
    cues.go();
  };

  const run = (line: number): void => {
    go();
    cues.run(line);
    if (cues.states[line]!.is !== "in line") last = line;
    plan();
  };
  const give = (isYes: boolean): void => {
    const line = asking();
    if (!line || answer !== undefined) return;
    go();
    last = line;
    if (line === 3 || calm.matches || !frame) return cues.answer(isYes);
    answer = String(isYes);
    frame.show(stand());
    later(DROP, () => cues.answer(isYes));
  };

  /** On a small screen the keys can stand where the object is out of sight. */
  const reveal = (): void => {
    const { top, bottom } = box.getBoundingClientRect();
    if (!narrow.matches || (top >= 40 && bottom <= innerHeight)) return;
    const behavior = calm.matches ? "instant" : "smooth";
    box.scrollIntoView({ behavior, block: "start" });
  };
  const on = (button: HTMLElement, act: () => void): void =>
    button.addEventListener(
      "click",
      () => {
        act();
        reveal();
      },
      { signal },
    );
  rows.forEach((row, line) => on(row, () => run(line)));
  on(yes, () => give(true));
  on(no, () => give(false));
  on(stopKey, () => {
    go();
    cues.stopUpload();
  });
  on(again, () => {
    begin();
    if (!calm.matches) go();
  });
  canvas.addEventListener(
    "click",
    ({ clientX, clientY }) => {
      const line = frame?.indexAt(clientX, clientY) ?? -1;
      if (line !== -1) run(line);
    },
    { signal },
  );
  canvas.addEventListener(
    "pointermove",
    ({ clientX, clientY }) => {
      const line = frame?.indexAt(clientX, clientY) ?? -1;
      const isFree = line !== -1 && cues.states[line]!.is === "closed";
      canvas.style.cursor = isFree ? "pointer" : "";
    },
    { signal, passive: true },
  );

  for (const name of ["pointerdown", "keydown"] as const)
    addEventListener(name, () => (isTouched = true), {
      signal,
      capture: true,
      passive: true,
    });
  /** The clocks start when it is seen. With less motion, they wait for the visitor. */
  const wake = (): void => {
    if (!isSeen || calm.matches || isGoing) return;
    go();
    later(DEMONSTRATE, () => {
      if (!isTouched && isSeen) give(true);
    });
  };

  const watch = new IntersectionObserver((entries) => {
    isSeen = entries.at(-1)!.isIntersecting;
    frame?.rest(!isSeen);
    if (frame) wake();
  });
  watch.observe(box);
  const lost = (): void => {
    frame = undefined;
    write();
  };

  begin();
  void openWhenIdle(
    canvas,
    signal,
    () => ({ stand: stand(), view: HOME }),
    lost,
  )
    .then((opened) => {
      if (!opened) return;
      frame = opened;
      // Somebody may have pressed a key in the meantime.
      frame.show(stand(), { isCalm: true });
      frame.rest(!isSeen);
      frame.draw();
      write();
      wake();
    })
    .catch(lost);

  const { pressed } = stage as { pressed?: HTMLElement | null };
  stage.dataset.ready = "";
  pressed?.click();

  return () => {
    stopping.abort();
    for (const timer of timers) clearTimeout(timer);
    watch.disconnect();
    cues.end();
    frame?.dispose();
    frame = undefined;
  };
}
