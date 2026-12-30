/** Draws the scenes on the slab. What happens in them is in `_home/demo.ts`. */
import { createDemo } from "../../_home/demo";
import type { Card, Demo, LineState } from "../../_home/demo";
import type { Scene } from "../../_home/scenes";

const PRESS = 170;

const show = (value: unknown): string =>
  typeof value === "string" ? `"${value}"` : String(value);

const wordsFor = (state: LineState): string => {
  switch (state.is) {
    case "idle": {
      return "run";
    }
    case "queued": {
      return "in line";
    }
    case "answered": {
      return typeof state.value === "string" && state.value === "loaded"
        ? "loaded"
        : show(state.value);
    }
    default: {
      return state.is;
    }
  }
};

export function startStage(stage: HTMLElement): () => void {
  const find = <T extends HTMLElement>(selector: string): T =>
    stage.querySelector<T>(selector)!;
  const scenes: Scene[] = JSON.parse(find("[data-scenes]").textContent!);
  const slab = find("[data-slab]");
  const screen = find("[data-screen]");
  const lines = find("[data-lines]");
  const channels = find("[data-channels]");
  const got = find("[data-got]");
  const value = find("[data-value]");
  const listening = new AbortController();
  const { signal } = listening;
  const timers = new Set<number>();
  const later = (run: () => void, after: number): void => {
    timers.add(window.setTimeout(run, after));
  };

  let scene = scenes[0]!;
  let demo: Demo;
  let before: readonly LineState[] = [];
  const cards = new Map<string, HTMLElement>();
  /** The line that a person ran, so that its card gets the focus, and the line after it. */
  let ranBy: number | undefined;

  const make = (name: string, className: string, text = ""): HTMLElement => {
    const element = document.createElement(name);
    if (className) element.className = className;
    element.textContent = text;
    return element;
  };

  const press = (card: Card, button: HTMLElement, answer: unknown): void => {
    const field = cards.get(card.id)?.querySelector("input");
    button.dataset.pressed = "";
    later(() => {
      delete button.dataset.pressed;
      demo.answer(card.id, answer, field?.value);
    }, PRESS);
  };

  const build = (card: Card, isStill: boolean): HTMLElement => {
    const { ask, id, line } = card;
    const element = make("div", "card");
    element.dataset.line = String(line);
    if (isStill) element.dataset.still = "";
    element.setAttribute("role", "dialog");
    element.setAttribute("aria-label", ask.title);
    element.append(make("p", "title", ask.title));
    if (ask.text) element.append(make("p", "text", ask.text));
    if (ask.field !== undefined) {
      const input = document.createElement("input");
      input.value = ask.field;
      input.setAttribute("aria-label", ask.title);
      input.addEventListener("input", () => demo.change(id));
      element.append(input);
      demo.change(id);
    }
    const answers = make("div", "answers");
    const { inside } = ask;
    if (inside) {
      const button = make("button", "", inside.label);
      button.addEventListener("click", () => press(card, button, inside));
      answers.append(button);
    }
    for (const { label, main, value: answer } of ask.answers) {
      const button = make("button", main ? "main" : "", label);
      button.addEventListener("click", () => press(card, button, answer));
      answers.append(button);
    }
    element.append(answers);
    return element;
  };

  /** From a card that goes, back to where the visitor came from. */
  const moveFocus = (element: HTMLElement): void => {
    if (!element.contains(document.activeElement)) return;
    const below = [...cards.values()].findLast(
      (card) => card !== element && !card.inert,
    );
    const isInside = below !== undefined && isInner(scene);
    (isInside
      ? below.querySelector<HTMLElement>("input, button")
      : lines.querySelector<HTMLElement>(
          `[data-line="${element.dataset.line}"]`,
        )
    )?.focus({ preventScroll: true });
  };

  const drawCards = (isStill: boolean): void => {
    const now = demo.cards;
    const isThere = new Set(now.map(({ id }) => id));
    for (const [id, element] of cards) {
      if (isThere.has(id)) continue;
      moveFocus(element);
      element.remove();
      cards.delete(id);
    }
    let behind = 0;
    for (const card of now) {
      let element = cards.get(card.id);
      if (!element) {
        element = build(card, isStill);
        cards.set(card.id, element);
        screen.append(element);
        if (ranBy === card.line) {
          ranBy = undefined;
          element
            .querySelector<HTMLElement>("input, button")
            ?.focus({ preventScroll: true });
        }
      }
      if (card.isQueued) behind += 1;
      element.style.setProperty("--behind", String(card.isQueued ? behind : 0));
      element.style.zIndex = card.isQueued ? String(-behind) : "";
      if (card.isLeaving) moveFocus(element);
      element.inert = card.isQueued || card.isLeaving;
      element.toggleAttribute("data-queued", card.isQueued);
      element.toggleAttribute("data-leaving", card.isLeaving);
      element.toggleAttribute("data-loading", card.isLoading);
      const text = element.querySelector(".text");
      if (text && text.textContent !== card.text) text.textContent = card.text;
    }
  };

  const tell = (line: number, state: LineState): void => {
    const { file } = scene.lines[line]!;
    if (state.is === "waiting" || state.is === "idle") {
      got.dataset.is = "waiting";
      value.textContent = "await";
      delete value.dataset.long;
      find("[data-where]").textContent =
        state.is === "idle"
          ? "Run a line of the code."
          : `${file} waits for an answer. Give it one.`;
      return;
    }
    const text = state.is === "answered" ? show(state.value) : "Cancelled";
    const where =
      state.is === "answered"
        ? `went back to the line in ${file}.`
        : `The question of ${file} went with its dialog.`;
    got.dataset.is = state.is;
    value.textContent = text;
    value.toggleAttribute("data-long", text.length > 6);
    delete value.dataset.new;
    void value.offsetWidth;
    value.dataset.new = "";
    find("[data-where]").textContent = where;
    find("[data-status]").textContent = `${text} ${where}`;
  };

  const drawLines = (): void => {
    const now = demo.lines;
    now.forEach((state, index) => {
      const old = before[index];
      if (old?.is === state.is) return;
      const button = lines.children[index] as HTMLElement;
      const channel = channels.children[index] as HTMLElement;
      button.dataset.is = state.is;
      button.querySelector(".state")!.textContent = scene.lines[index]!.ask
        ? wordsFor(state)
        : wordsFor(state).replace("run", "");
      channel.dataset.is = state.is;
      delete channel.dataset.pulse;
      if (state.is === "answered" && old) {
        void channel.offsetWidth;
        channel.dataset.pulse = "";
      }
      const isQuestion = scene.lines[index]!.ask !== undefined;
      if (isQuestion && old && ["answered", "cancelled"].includes(state.is)) {
        tell(index, state);
      }
    });
    before = now;
  };

  const draw = (isStill = false): void => {
    drawLines();
    drawCards(isStill);
  };

  /** Changes of one moment are drawn once. */
  let isPlanned = false;
  const plan = (): void => {
    if (isPlanned) return;
    isPlanned = true;
    queueMicrotask(() => {
      isPlanned = false;
      if (!signal.aborted) draw();
    });
  };

  const run = (line: number): void => {
    demo.run(line);
    if (demo.lines[line]!.is === "waiting") tell(line, { is: "waiting" });
  };

  const drawScene = (): void => {
    lines.replaceChildren(
      ...scene.lines.map(({ ask, code, file }, index) => {
        const button = make("button", "line") as HTMLButtonElement;
        button.type = "button";
        button.dataset.line = String(index);
        button.dataset.is = "idle";
        button.disabled = !ask || (index > 0 && isInner(scene));
        button.setAttribute("aria-label", `Run ${file}: ${code}`);
        button.append(
          make("span", "file", file),
          make("code", "", code),
          make("span", "state", button.disabled ? "" : "run"),
        );
        return button;
      }),
    );
    channels.replaceChildren(...scene.lines.map(() => make("i", "")));
  };

  const start = (next: Scene): void => {
    demo?.stop();
    scene = next;
    slab.dataset.scene = scene.id;
    cards.clear();
    screen.querySelectorAll(".card").forEach((card) => card.remove());
    before = [];
    find("[data-about]").textContent = scene.text;
    demo = createDemo(scene, plan);
    drawScene();
    draw();
    const all = ["in-line", "several", "toast"].includes(scene.id);
    scene.lines.forEach((_, line) => {
      if (line > 0 && !all) return;
      later(() => run(line), 220 + line * (scene.id === "in-line" ? 60 : 380));
    });
  };

  // What the server drew is the first moment of the first scene.
  demo = createDemo(scene, plan);
  before = demo.lines;
  screen.querySelector("[data-still]")?.remove();
  demo.run(0);
  before = demo.lines;
  draw(true);

  /** One question with its answer. Then it's the turn of the visitor. */
  const play = (): void => {
    later(() => {
      const button = screen.querySelector<HTMLElement>(".card .main");
      button?.click();
    }, 1500);
    later(() => run(1), 2900);
    later(() => run(2), 3500);
  };
  const isStillAllowed = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!isStillAllowed) play();

  const takeOver = (): void => {
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
  };
  stage.addEventListener(
    "pointerdown",
    (event) => {
      if (event.isTrusted) takeOver();
    },
    { capture: true, signal },
  );
  stage.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Enter" || event.key === " ") takeOver();
      if (event.key !== "Escape") return;
      const card = [...cards].findLast(([, element]) =>
        element.contains(document.activeElement),
      );
      card?.[1]
        .querySelector<HTMLElement>(".answers button:not(.main)")
        ?.click();
    },
    { capture: true, signal },
  );
  lines.addEventListener(
    "click",
    (event) => {
      const button = (event.target as Element).closest<HTMLElement>(".line");
      if (!button) return;
      const line = Number(button.dataset.line);
      ranBy = event.detail === 0 ? line : undefined;
      run(line);
    },
    { signal },
  );
  for (const pick of stage.querySelectorAll<HTMLElement>("[data-pick]")) {
    pick.addEventListener(
      "click",
      () => {
        for (const other of stage.querySelectorAll("[data-pick]")) {
          other.setAttribute("aria-pressed", String(other === pick));
        }
        takeOver();
        start(scenes.find(({ id }) => id === pick.dataset.pick)!);
      },
      { signal },
    );
  }

  return () => {
    listening.abort();
    takeOver();
    demo.stop();
  };
}

/** The second line of these runs only from inside of the first one. */
const isInner = ({ id }: Scene): boolean => ["unsaved", "inside"].includes(id);
