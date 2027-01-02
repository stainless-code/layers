/**
 * The four lines of the home page, run with the real core: one opens something and goes on,
 * one waits for the answer, one keeps changing what is open, and one comes after another.
 * It knows nothing about the drawing.
 */
import {
  createLayer,
  isLayerCancelledError,
  LayerClient,
  layerOptions,
} from "@stainless-code/layers";
import type { LayerState } from "@stainless-code/layers";

export type CueId = "saved" | "remove" | "upload" | "login";

export interface Cue {
  id: CueId;
  file: string;
  code: string;
  /** What this line does with what it opens. */
  does: string;
  /** What stands on the thing that it opens. */
  says: string;
}

export const CUES: readonly Cue[] = [
  {
    id: "saved",
    file: "save.ts",
    code: "saved.open()",
    does: "Opens it and goes on",
    says: "Saved",
  },
  {
    id: "remove",
    file: "files.ts",
    code: "const ok = await remove.open()",
    does: "Waits for the answer",
    says: "Delete 3 files?",
  },
  {
    id: "upload",
    file: "upload.ts",
    code: "upload.update({ percent })",
    does: "Keeps changing it",
    says: "percent",
  },
  {
    id: "login",
    file: "session.ts",
    code: "const user = await login.open()",
    does: "Waits for its turn",
    says: "Sign in",
  },
];

export interface CueState {
  is: "closed" | "open" | "in line" | "leaving";
  /** How far the upload is. It stays after the end, for the way up. */
  percent: number;
  /** What came back to the line. */
  got?: { value: unknown };
}

/** How long something takes to leave. */
export const LEAVE = 900;
/** Layers has no clock. The line that shows "Saved" brings its own. */
export const SHOWN = 5000;
const STEP = 170;
/** How far the upload is when the page opens. */
export const BEGUN = 35;

export interface Cues {
  readonly states: readonly CueState[];
  /** What any other code can ask for: what is open, and what waits for its turn. */
  readonly seen: { open: readonly string[]; inLine: readonly string[] };
  /** Starts the clocks of what is open from the beginning. */
  go: () => void;
  run: (line: number) => void;
  /** Gives the answer to the question that is open. */
  answer: (isYes: boolean) => void;
  stopUpload: () => void;
  end: () => void;
}

export const createCues = (onChange: () => void): Cues => {
  const client = new LayerClient({
    defaultStackOptions: { questions: { scope: { strategy: "serial" } } },
  });
  const exitingDelay = LEAVE;
  const saved = createLayer(
    layerOptions<void, void>({ key: ["saved"], stack: "notes", exitingDelay }),
    client,
  );
  const remove = createLayer(
    layerOptions<void, boolean>({
      key: ["remove"],
      stack: "questions",
      exitingDelay,
    }),
    client,
  );
  const upload = createLayer(
    layerOptions<{ percent: number }, void>({
      key: ["upload"],
      stack: "work",
      exitingDelay,
    }),
    client,
  );
  const login = createLayer(
    layerOptions<void, string | undefined>({
      key: ["login"],
      stack: "questions",
      exitingDelay,
    }),
    client,
  );

  const stacks = ["notes", "questions", "work"].map((id) =>
    client.getStack(id),
  );
  const got: CueState["got"][] = [];
  const timers = new Set<ReturnType<typeof setTimeout>>();
  let percent = BEGUN;

  const find = (line: number): LayerState | undefined =>
    stacks
      .flatMap((stack) => [
        ...stack.getSnapshot(),
        ...stack.getQueuedSnapshot(),
      ])
      .findLast(({ key }) => key[0] === CUES[line]!.id) as
      | LayerState
      | undefined;
  const isThere = (line: number): boolean => {
    const layer = find(line);
    return layer !== undefined && layer.phase !== "dismissed";
  };
  const later = (wait: number, run: () => void): void => {
    const timer = setTimeout(() => {
      timers.delete(timer);
      run();
    }, wait);
    timers.add(timer);
  };
  const waitFor = async (
    line: number,
    answer: Promise<unknown>,
  ): Promise<void> => {
    try {
      got[line] = { value: await answer };
      onChange();
    } catch (error) {
      if (!isLayerCancelledError(error)) throw error;
    }
  };

  const closeSaved = (): void => later(SHOWN, () => void saved.dismiss());
  const goOn = (): void =>
    later(STEP, () => {
      if (!isThere(2)) return;
      percent = Math.min(100, percent + 1);
      upload.update({ percent });
      if (percent < 100) goOn();
      else later(1600, () => void upload.dismiss());
    });
  const open: readonly (() => void)[] = [
    () => void saved.open(),
    () => void waitFor(1, remove.open()),
    () => void upload.open({ percent }),
    () => void waitFor(3, login.open()),
  ];
  for (const openIt of open) openIt();
  const stop = stacks.map((stack) => stack.subscribe(onChange));

  return {
    get states() {
      return CUES.map((_, line): CueState => {
        const layer = find(line);
        const is = !layer
          ? "closed"
          : layer.phase === "queued"
            ? "in line"
            : layer.phase === "dismissed"
              ? "leaving"
              : "open";
        return { is, percent, ...(got[line] && { got: got[line] }) };
      });
    },
    get seen() {
      const nameOf = ({ key }: { key: readonly unknown[] }) => String(key[0]);
      return {
        open: stacks
          .flatMap((stack) => stack.getSnapshot())
          .filter(({ phase }) => phase !== "dismissed")
          .map(nameOf),
        inLine: stacks
          .flatMap((stack) => stack.getQueuedSnapshot())
          .map(nameOf),
      };
    },
    go() {
      closeSaved();
      goOn();
    },
    run(line) {
      if (isThere(line)) return;
      got[line] = undefined;
      if (line === 2) percent = 0;
      open[line]!();
      if (line === 0) closeSaved();
      if (line === 2) goOn();
      onChange();
    },
    answer(isYes) {
      if (find(1)?.phase === "active") void remove.dismiss(isYes);
      else void login.dismiss(isYes ? "Ada" : undefined);
    },
    stopUpload: () => void upload.dismiss(),
    end() {
      for (const timer of timers) clearTimeout(timer);
      for (const one of stop) one();
      for (const stack of stacks) void stack.cancelAll();
    },
  };
};

/** The line of code, once its answer is there. */
export const settled = (
  { code }: Pick<Cue, "code">,
  value: unknown,
): readonly [before: string, value: string] => [
  /^const \w+ = /u.exec(code)?.[0] ?? "",
  typeof value === "string" ? `"${value}"` : String(value),
];
