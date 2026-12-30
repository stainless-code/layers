/**
 * Plays one history on the real core, through its public API, and writes down what can be
 * seen. No blocker answers, no load ends and no timer rings until the history says so, so
 * a history does the same each time. Test-only; not published.
 */
import {
  childStackId,
  createLayer,
  createLayerGroup,
  isLayerCancelledError,
  keySignature,
  LayerClient,
} from "../src/index";
import type {
  DismissAllMode,
  Layer,
  LayerStack,
  StackOptions,
} from "../src/index";
import { viewOf } from "./rules";
import type { Fact, Views } from "./rules";

export interface Setup {
  /** How the first and the second stack treat a second layer. */
  one: "block" | "advance" | "parallel";
  two: "block" | "parallel";
  gc: boolean;
}

/** `of` picks a layer: from 6 on, among all that were ever opened, also one that has left. */
export type Action = { rest: boolean } & (
  | {
      do: "open";
      stack: 0 | 1;
      key: 0 | 1;
      upsert: boolean;
      load: boolean;
      enter: 0 | 10;
      exit: 0 | 10;
    }
  /** Opens in the child stack of a layer group of `of`. */
  | {
      do: "child";
      of: number;
      key: 0 | 1;
      upsert: boolean;
      load: boolean;
      exit: 0 | 10;
    }
  | { do: "update"; of: number; by: "layer" | "key" | "id" }
  | { do: "dismiss"; of: number; by: "layer" | "key" | "id"; force: boolean }
  | { do: "cancelQueued"; of: number; byId: boolean }
  | { do: "dismissAll"; stack: number; mode: DismissAllMode }
  | { do: "cancelAll"; stack: number }
  | {
      do: "block";
      of: number;
      where: "layer" | "stack";
      says: "asks" | "yes" | "no" | "throws";
    }
  /** Answers one blocker that asks. */
  | { do: "answer"; of: number; says: "yes" | "no" | "throws" }
  | { do: "load"; of: number; ok: boolean }
  | { do: "settle"; of: number }
  | { do: "pass" }
  /** A subscriber does this when it next hears of a change. */
  | { do: "listen"; does: Action }
);

type AnyStack = LayerStack<any, number | undefined, Error, unknown>;
type AnyLayer = Layer<any, number | undefined, Error, unknown>;

const STRATEGY: Record<Setup["one"], StackOptions> = {
  block: { scope: { strategy: "serial" } },
  advance: { scope: { strategy: "serial", onLoadError: "advance" } },
  parallel: {},
};

/** `setTimeout` goes on only with `pass`. */
function takeClock() {
  const real = { setTimeout, clearTimeout };
  const timers = new Map<number, { at: number; ring: () => void }>();
  let last = 0;
  const clock = {
    now: 0,
    pass(ms: number) {
      clock.now += ms;
      for (const [id, { at, ring }] of timers)
        if (at <= clock.now && timers.delete(id)) ring();
    },
    giveBack: () => void Object.assign(globalThis, real),
  };
  globalThis.setTimeout = ((ring: () => void, ms = 0) => {
    timers.set(++last, { at: clock.now + ms, ring });
    return last;
  }) as never;
  globalThis.clearTimeout = ((id: number) => void timers.delete(id)) as never;
  return clock;
}

export async function play(
  setup: Setup,
  actions: readonly Action[],
): Promise<Fact[]> {
  const facts: Fact[] = [];
  const tell = (fact: Fact) => void facts.push(fact);
  const clock = takeClock();
  const warn = console.warn;
  console.warn = () => {};

  const gcTime = setup.gc ? 15 : 0;
  const client = new LayerClient({
    defaultStackOptions: {
      one: { ...STRATEGY[setup.one], gcTime },
      two: { ...STRATEGY[setup.two], gcTime },
    },
  });
  const stacks = new Map<string, AnyStack>();
  const layers: { layer: AnyLayer; stack: AnyStack; key: unknown[] }[] = [];
  const asks: {
    id: number;
    say: (says: "yes" | "no" | "throws") => void;
    layer: AnyLayer;
  }[] = [];
  const loads: { layer: () => AnyLayer; end: (ok: boolean) => void }[] = [];
  const parents = new Map<string, AnyStack>();
  const shown = new Set<string>();
  let listener: Action | undefined;
  let isWinding = false;
  let isQuiet = true;
  /** A subscriber acts in the middle of a change, where snapshots are not all new yet. */
  let isNested = false;
  let numbers = 0;
  const next = () => ++numbers;

  const views = (): Views =>
    Object.fromEntries([...stacks].map(([id, s]) => [id, viewOf(s)]));
  const look = (is: "now" | "rest" | "end") =>
    tell({ is, at: clock.now, views: views() });
  const rest = async (is: "rest" | "end" = "rest") => {
    await new Promise((resolve) => void setImmediate(resolve));
    look(is);
  };
  const stackOf = (id: string, parent?: string): AnyStack => {
    let stack = stacks.get(id);
    if (stack) return stack;
    stack = client.getStack(id) as unknown as AnyStack;
    stacks.set(id, stack);
    const { scope } = stack.options;
    const advances = scope?.onLoadError === "advance";
    tell({ is: "stack", stack: id, serial: !!scope, advances, parent });
    const mine = stack;
    mine.subscribe(() => {
      for (const s of mine.getSnapshot()) shown.add(s.id);
      tell({ is: "see", at: clock.now, stack: id, view: viewOf(mine) });
      const does = listener;
      listener = undefined;
      if (!does) return;
      isNested = true;
      act(does);
      isNested = false;
    });
    return mine;
  };
  stackOf("one");
  stackOf("two");

  const openOn = (
    stack: AnyStack,
    a: {
      key: 0 | 1;
      upsert: boolean;
      load: boolean;
      enter?: number;
      exit: number;
    },
  ) => {
    const key = ["k", a.key];
    const v = next();
    const isJudged = a.upsert && !listener && !isNested;
    if (isJudged) look("now");
    const layer = stack.open({
      key,
      payload: { v },
      upsert: a.upsert,
      enteringDelay: a.enter,
      exitingDelay: a.exit,
      loadFn: a.load
        ? ({ signal }) =>
            new Promise((resolve, reject) => {
              if (isWinding) return resolve("data");
              loads.push({
                layer: () => layer,
                end: (ok) => {
                  if (ok) return resolve("data");
                  const error = new Error(`load#${next()}`);
                  if (!signal.aborted)
                    tell({
                      is: "failed",
                      layer: layer.id,
                      error: error.message,
                    });
                  reject(error);
                },
              });
            })
        : undefined,
    });
    if (!layers.some((l) => l.layer === layer))
      layers.push({ layer, stack, key });
    const call = next();
    tell({ is: "call", call, layer: layer.id, exit: layer.exitingDelay });
    layer.promise.promise.then(
      (answer) => tell({ is: "settled", call, answer }),
      (error: Error) =>
        tell({
          is: "settled",
          call,
          error: isLayerCancelledError(error) ? "cancelled" : error.message,
        }),
    );
    if (isJudged) {
      tell({
        is: "upsert",
        stack: stack.id,
        key: keySignature(key),
        layer: layer.id,
        v,
      });
      look("now");
    }
  };

  /** Writes down that somebody asks layers to close, and returns how it ended. */
  const closing = (
    what: Omit<Extract<Fact, { is: "close" }>, "is" | "close">,
  ) => {
    const close = next();
    tell({ is: "close", close, ...what });
    return (result?: boolean) => tell({ is: "done", close, result });
  };

  /** A key means what is on screen: the topmost mounted layer that isn't leaving. */
  const onScreen = (stack: AnyStack, key: unknown[]) =>
    viewOf(stack).mounted.findLast(
      (s) => s.key === keySignature(key) && s.phase !== "dismissed",
    )?.id;
  const openIn = (stack: AnyStack) => {
    const { mounted, waiting } = viewOf(stack);
    return {
      mounted: mounted.map((s) => s.id),
      waiting: waiting.map((s) => s.id),
    };
  };
  const isHere = (id: string) =>
    [...stacks.values()].some((s) => {
      const { mounted, waiting } = openIn(s);
      return mounted.includes(id) || waiting.includes(id);
    });
  const all = () =>
    [...stacks.values()].map((s) => [
      s.getSnapshot(),
      s.getQueuedSnapshot(),
    ]) as unknown[][];
  /** Does something that concerns one layer only. If it has left, nothing may change. */
  const onLayer = async (
    layer: AnyLayer,
    what: string,
    work: () => void,
    isLater: boolean,
  ) => {
    const isGone =
      !isHere(layer.id) && (!isLater || isQuiet) && !listener && !isNested;
    const before = all();
    work();
    if (!isGone) return;
    if (isLater) await new Promise((resolve) => void setImmediate(resolve));
    const isSame = all().every((s, i) =>
      s.every((v, j) => v === before[i]?.[j]),
    );
    if (!isSame)
      tell({
        is: "ghost",
        what: `${what} of ${layer.id}, which has left, has changed a stack`,
      });
  };

  const addBlocker = (
    layer: AnyLayer,
    stack: AnyStack,
    where: "layer" | "stack",
    says: "asks" | "yes" | "no" | "throws",
  ) => {
    const ask = (of: AnyLayer): boolean | Promise<boolean> => {
      const id = next();
      tell({
        is: "asked",
        ask: id,
        layer: of.id,
        isGone: of.state.phase === "dismissed",
      });
      const decide = (allow: boolean) =>
        tell({ is: "decided", ask: id, allow });
      if (isWinding || says === "yes") return (decide(true), true);
      if (says === "no") return (decide(false), false);
      if (says === "throws") {
        decide(false);
        throw new Error("blocker");
      }
      return new Promise((resolve, reject) =>
        asks.push({
          id,
          layer: of,
          say: (how) => {
            decide(how === "yes");
            if (how === "throws") reject(new Error("blocker"));
            else resolve(how === "yes");
          },
        }),
      );
    };
    if (where === "layer") layer.addBlocker(() => ask(layer));
    else
      stack.addBlocker((state) =>
        // `getLayer` misses a waiting layer, `layers` one that is just being opened.
        ask(
          stack.getLayer(state.id) ??
            layers.find((l) => l.layer.id === state.id)!.layer,
        ),
      );
  };

  function act(action: Action): Promise<void> | void {
    if (action.do === "open")
      return openOn(stackOf(action.stack ? "two" : "one"), action);
    if (action.do === "listen") {
      listener = action.does;
      return;
    }
    if (action.do === "pass") return clock.pass(10);
    if (action.do === "cancelAll" || action.do === "dismissAll") {
      const stack = [...stacks.values()][action.stack % stacks.size]!;
      const { mounted, waiting } = openIn(stack);
      if (action.do === "cancelAll") {
        const done = closing({
          layers: [...mounted, ...waiting],
          cancel: true,
        });
        void stack.cancelAll();
        return done();
      }
      const answer = next();
      const isForced = action.mode === "force";
      // The queue is drained without mounting and without asking.
      const drained = closing({ layers: waiting, answer, force: true });
      const done = closing({
        layers: mounted,
        answer,
        force: isForced,
        sweeps: stack.id,
      });
      void stack.dismissAll(answer, { mode: action.mode }).then(() => done());
      return drained();
    }
    if (action.do === "answer") {
      const [ask] = asks.splice(action.of % (asks.length || 1), 1);
      if (!ask) return;
      return onLayer(
        ask.layer,
        "a late answer",
        () => ask.say(action.says),
        true,
      );
    }
    if (action.do === "load") {
      const [load] = loads.splice(action.of % (loads.length || 1), 1);
      if (!load) return;
      return onLayer(
        load.layer(),
        "a late load",
        () => load.end(action.ok),
        true,
      );
    }
    // Mostly one that is still there, and for `cancelQueued` one that waits.
    const here = layers.filter(({ layer, stack }) =>
      action.do === "cancelQueued"
        ? openIn(stack).waiting.includes(layer.id)
        : isHere(layer.id),
    );
    const pool = action.of < 6 && here.length > 0 ? here : layers;
    const picked = pool[action.of % (pool.length || 1)];
    if (!picked) return;
    const { layer, stack, key } = picked;
    const handle = createLayer<{ v: number }, number | undefined>(
      { key, stack: stack.id },
      client,
    );
    switch (action.do) {
      case "child": {
        // Only a layer that has been on screen has a call context to make a group with.
        if (layer.state.phase === "queued" || !shown.has(layer.id)) return;
        let child = parents.get(layer.id);
        if (!child) {
          const parent = { stackId: stack.id, layerId: layer.id };
          createLayerGroup(client, parent);
          child = stackOf(childStackId(parent), layer.id);
          parents.set(layer.id, child);
        }
        return openOn(child, action);
      }
      case "update": {
        const v = next();
        if (action.by === "layer")
          return void onLayer(
            layer,
            "an update",
            () => stack.update(layer, { v }),
            false,
          );
        const id = action.by === "id" ? layer.id : undefined;
        const isJudged = !listener && !isNested;
        if (isJudged) {
          look("now");
          tell({
            is: "update",
            stack: stack.id,
            key: keySignature(key),
            id,
            v,
          });
        }
        handle.update({ v }, id ? { id } : undefined);
        if (isJudged) look("now");
        return;
      }
      case "dismiss": {
        const { by, force } = action;
        const answer = next();
        const aimed = by === "key" ? onScreen(stack, key) : layer.id;
        const done = closing({
          layers: aimed ? [aimed] : [],
          answer,
          force,
        });
        const closed =
          by === "layer"
            ? stack.dismiss(layer, answer, { force })
            : handle.dismiss(answer, {
                force,
                ...(by === "id" && { id: layer.id }),
              });
        return void closed.then(done);
      }
      case "cancelQueued": {
        const { waiting } = viewOf(stack);
        const aimed = waiting.find((s) =>
          action.byId ? s.id === layer.id : s.key === keySignature(key),
        );
        const answer = next();
        const done = closing({
          layers: aimed ? [aimed.id] : [],
          answer,
          force: true,
        });
        return done(
          stack.cancelQueued(
            key,
            answer,
            action.byId ? { id: layer.id } : undefined,
          ),
        );
      }
      case "settle": {
        tell({ is: "settle", layer: layer.id });
        return void onLayer(
          layer,
          "settle()",
          () => stack.settle(layer),
          false,
        );
      }
      case "block": {
        return addBlocker(layer, stack, action.where, action.says);
      }
    }
  }

  /** Everybody agrees, every load ends, and what is on screen is closed. */
  const windDown = async () => {
    isWinding = true;
    listener = undefined;
    for (let round = 0; round < 40; round++) {
      for (const load of loads.splice(0)) load.end(true);
      for (const ask of asks.splice(0)) ask.say("yes");
      clock.pass(10);
      await rest();
      const open = [...stacks.values()].flatMap((stack) =>
        stack
          .getSnapshot()
          .filter((s) => s.phase !== "dismissed")
          .map((s) => ({ stack, layer: stack.getLayer(s.id)! })),
      );
      if (all().every((s) => s.every((v) => (v as unknown[]).length === 0)))
        break;
      for (const { stack, layer } of open) {
        const answer = next();
        const done = closing({ layers: [layer.id], answer });
        void stack.dismiss(layer, answer).then(done);
      }
      await rest();
    }
    await rest("end");
  };

  try {
    for (const action of actions) {
      // Without a `rest`, the next action is in the same tick.
      const wait = act(action);
      if (wait) await wait;
      look("now");
      if (action.rest) await rest();
      isQuiet = action.rest;
    }
    await windDown();
    return facts;
  } finally {
    clock.giveBack();
    console.warn = warn;
  }
}
