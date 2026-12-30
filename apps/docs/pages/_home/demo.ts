/** Runs a scene of the home page with the real core. It knows nothing about the drawing. */
import {
  createLayer,
  createLayerGroup,
  isLayerCancelledError,
  LayerClient,
  layerOptions,
} from "@stainless-code/layers";
import type { LayerStack } from "@stainless-code/layers";

import type { Ask, Scene } from "./scenes";

export type LineState =
  | { is: "idle" }
  | { is: "waiting" }
  /** Its question stands in line behind another one. */
  | { is: "queued" }
  | { is: "answered"; value: unknown }
  | { is: "cancelled" };

export interface Card {
  id: string;
  line: number;
  ask: Ask;
  /** The text now: loaded, or changed by an answer from inside. */
  text: string;
  isLoading: boolean;
  isLeaving: boolean;
  /** Not on the screen yet. */
  isQueued: boolean;
}

export interface Demo {
  readonly lines: readonly LineState[];
  readonly cards: readonly Card[];
  /** Calls the code of a line. */
  run: (line: number) => void;
  /** What a button of a card does. With a field, `text` is what stands in it. */
  answer: (id: string, value: unknown, text?: string) => void;
  /** Tells that the text in the field of a card isn't the first one any more. */
  change: (id: string) => void;
  stop: () => void;
}

interface Payload {
  line: number;
  ask: Ask;
  text: string;
}

/** How long a card takes to leave. The stage moves it in this time. */
export const LEAVE = 260;
const LOAD = 1500;
const STACK = "demo";

export function createDemo(scene: Scene, onChange: () => void): Demo {
  const client = new LayerClient({
    defaultStackOptions: {
      [STACK]: {
        scope: { strategy: scene.id === "in-line" ? "serial" : "parallel" },
      },
    },
  });
  const lines: LineState[] = scene.lines.map(() => ({ is: "idle" }));
  const changed = new Set<string>();
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const stacks = new Map<string, LayerStack<any, any, any, any>>();
  const unsubscribe: (() => void)[] = [];

  const watch = (id: string): void => {
    if (stacks.has(id)) return;
    const stack = client.getStack(id);
    stacks.set(id, stack);
    unsubscribe.push(stack.subscribe(onChange));
  };
  watch(STACK);

  const set = (line: number, state: LineState): void => {
    lines[line] = state;
    onChange();
  };

  /** Waits for the answer to a line, as the code in it does. */
  const wait = async <T>(line: number, answer: Promise<T>): Promise<T> => {
    set(line, { is: "waiting" });
    try {
      const value = await answer;
      set(line, { is: "answered", value });
      return value;
    } catch (error) {
      if (isLayerCancelledError(error)) set(line, { is: "cancelled" });
      throw error;
    }
  };

  const optionsOf = (line: number) =>
    layerOptions<Payload, unknown>({
      stack: STACK,
      key: [scene.lines[line]!.file],
      exitingDelay: LEAVE,
    });

  const load = async (line: number, text: string): Promise<string> => {
    set(line, { is: "waiting" });
    await new Promise((resolve) => timers.add(setTimeout(resolve, LOAD)));
    set(line, { is: "answered", value: "loaded" });
    return text;
  };

  const run = (line: number): void => {
    const ask = scene.lines[line]?.ask;
    if (!ask || ["waiting", "queued"].includes(lines[line]!.is)) return;
    const { loads, leaves } = ask;
    const layer = createLayer<Payload, unknown>(
      {
        ...optionsOf(line),
        ...(loads && { loadFn: () => load(line + 1, loads) }),
      },
      client,
    );
    const answer = layer.open({ line, ask, text: ask.text });
    const opened = layer.current;
    if (opened && ask.field !== undefined) {
      opened.addBlocker(async () => {
        if (!changed.has(opened.id)) return true;
        return Boolean(await openInside(opened.id, line + 1));
      });
    }
    if (opened && leaves) {
      timers.add(
        setTimeout(() => void layer.dismiss(leaves.value), leaves.after),
      );
    }
    wait(line, answer).catch(() => undefined);
  };

  /** Opens the question of a line inside a card. It goes when the card goes. */
  const openInside = (parent: string, line: number): Promise<unknown> => {
    const ask = scene.lines[line]!.ask!;
    const group = createLayerGroup(client, {
      stackId: STACK,
      layerId: parent,
    });
    watch(group.stackId);
    const answer = group.open<Payload, unknown>({
      key: [scene.lines[line]!.file],
      exitingDelay: LEAVE,
      payload: { line, ask, text: ask.text },
    });
    return wait(line, answer);
  };

  return {
    get lines() {
      const queued = new Set(
        client
          .getStack(STACK)
          .getQueuedSnapshot()
          .map(({ payload }) => (payload as Payload).line),
      );
      return lines.map((state, line): LineState =>
        state.is === "waiting" && queued.has(line) ? { is: "queued" } : state,
      );
    },
    get cards() {
      return [...stacks.values()].flatMap((stack) =>
        [
          ...stack.getSnapshot().map((layer) => ({ layer, isQueued: false })),
          ...stack
            .getQueuedSnapshot()
            .map((layer) => ({ layer, isQueued: true })),
        ].map(({ layer, isQueued }): Card => {
          const { line, ask, text } = layer.payload as Payload;
          return {
            id: layer.id,
            line,
            ask,
            text: typeof layer.data === "string" ? layer.data : text,
            isLoading: layer.phase === "pending",
            isLeaving: layer.transition === "exiting",
            isQueued,
          };
        }),
      );
    },
    run,
    answer: (id, value, text) => {
      for (const stack of stacks.values()) {
        const layer = stack.getLayer(id);
        if (!layer) continue;
        const { ask, line } = layer.state.payload as Payload;
        const inside = ask.inside;
        if (inside && value === inside) {
          if (lines[inside.line]!.is === "waiting") return;
          openInside(id, inside.line).then(
            (role) => stack.update(layer, { line, ask, text: `Role: ${role}` }),
            () => undefined,
          );
          return;
        }
        // Saving doesn't ask what to do with the change.
        const saves = text !== undefined && value !== undefined;
        void stack.dismiss(layer, saves ? text : value, { force: saves });
      }
    },
    change: (id) => changed.add(id),
    stop: () => {
      for (const timer of timers) clearTimeout(timer);
      for (const stop of unsubscribe) stop();
      for (const id of stacks.keys()) client.cancelAll(id);
    },
  };
}
