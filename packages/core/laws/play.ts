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
  notifyManager,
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
      load: Load;
      enter: 0 | 10;
      exit: 0 | 10;
    }
  /** Opens in the child stack of a layer group of `of`. */
  | {
      do: "child";
      of: number;
      key: 0 | 1;
      upsert: boolean;
      load: Load;
      exit: 0 | 10;
    }
  | { do: "update"; of: number; by: "layer" | "key" | "id" }
  /** `silent`: without an answer. */
  | {
      do: "dismiss";
      of: number;
      by: "layer" | "key" | "id";
      force: boolean;
      silent?: boolean;
    }
  | { do: "cancelQueued"; of: number; byId: boolean }
  | { do: "dismissAll"; stack: number; mode: DismissAllMode }
  | { do: "cancelAll"; stack: number }
  /**
   * With `closes`, the blocker closes a layer before it says so, the first time it is
   * asked. With "asks", it does that once it has its answer, so after an `await`.
   */
  | {
      do: "block";
      of: number;
      where: "layer" | "stack";
      says: "asks" | "yes" | "no" | "throws";
      closes?: Closes;
    }
  | { do: "unblock"; of: number }
  /** Answers one blocker that asks. */
  | { do: "answer"; of: number; says: "yes" | "no" | "throws" }
  | { do: "load"; of: number; ok: boolean }
  | { do: "settle"; of: number }
  | { do: "pass" }
  /** A subscriber does this when it next hears of a change. */
  | { do: "listen"; does: Action }
  /** From now on a listener throws whenever it is called. */
  | { do: "throws"; from: Thrower }
);

/** What a blocker closes: the layer it is asked about, or one picked like `of`. */
export interface Closes {
  to: "own" | number;
  how: "dismiss" | "force" | "dismissAll";
  /** Whether the blocker's answer waits for that close. */
  waits: boolean;
}

/** Of a stack, of `subscribeNotify`, or of `subscribeStacks`. */
export type Thrower = "subscribe" | "notify" | "stacks";

/** `asks` waits for the history, and `throws` fails at once. */
export type Load = "no" | "asks" | "throws";

type AnyStack = LayerStack<any, number | undefined, Error, unknown>;
type AnyLayer = Layer<any, number | undefined, Error, unknown>;

const STRATEGY: Record<Setup["one"], StackOptions> = {
  block: { scope: { strategy: "serial" } },
  advance: { scope: { strategy: "serial", onLoadError: "advance" } },
  parallel: {},
};

const BOOM = "listener boom";

/**
 * `setTimeout` goes on only with `pass`. The error of a listener, which the core hands to
 * `reportError` or to `console.error`, goes to `report`.
 */
function takeGlobals(report: () => void) {
  const real = { setTimeout, clearTimeout, reportError };
  const { error: print, warn } = console;
  const isOurs = (error: unknown) => (error as Error)?.message === BOOM;
  const timers = new Map<number, { at: number; ring: () => void }>();
  let last = 0;
  const clock = {
    now: 0,
    pass(ms: number) {
      clock.now += ms;
      for (const [id, { at, ring }] of timers)
        if (at <= clock.now && timers.delete(id)) ring();
    },
    giveBack() {
      Object.assign(globalThis, real);
      Object.assign(console, { error: print, warn });
    },
  };
  globalThis.setTimeout = ((ring: () => void, ms = 0) => {
    timers.set(++last, { at: clock.now + ms, ring });
    return last;
  }) as never;
  globalThis.clearTimeout = ((id: number) => void timers.delete(id)) as never;
  globalThis.reportError = (error) =>
    isOurs(error) ? report() : real.reportError(error);
  console.error = (...args) =>
    args.some(isOurs) ? report() : print.apply(console, args);
  console.warn = () => {};
  return clock;
}

export async function play(
  setup: Setup,
  actions: readonly Action[],
): Promise<Fact[]> {
  const facts: Fact[] = [];
  const tell = (fact: Fact) => void facts.push(fact);
  const clock = takeGlobals(() => tell({ is: "reported" }));

  const gcTime = setup.gc ? 15 : 0;
  const boom = (from: Thrower) => {
    if (isThrowing !== from) return;
    // `subscribeNotify` swallows on purpose.
    if (from !== "notify") tell({ is: "threw" });
    throw new Error(BOOM);
  };
  const client = new LayerClient({
    defaultStackOptions: {
      one: { ...STRATEGY[setup.one], gcTime },
      two: { ...STRATEGY[setup.two], gcTime },
    },
  });
  client.subscribeNotify(() => boom("notify"));
  client.subscribeStacks(() => boom("stacks"));
  const stacks = new Map<string, AnyStack>();
  const layers: { layer: AnyLayer; stack: AnyStack; key: unknown[] }[] = [];
  const asks: {
    id: number;
    say: (says: "yes" | "no" | "throws") => void;
    layer: AnyLayer;
    /** Its blocker closes a layer once it is answered. */
    isToClose: boolean;
  }[] = [];
  const loads: {
    layer: () => AnyLayer | undefined;
    end: (ok: boolean) => void;
  }[] = [];
  const unblocks: (() => void)[] = [];
  let isThrowing: Thrower | undefined;
  const parents = new Map<
    string,
    { child: AnyStack; parent: { stack: AnyStack; id: string } }
  >();
  const shown = new Set<string>();
  let listener: Action | undefined;
  let isWinding = false;
  let isQuiet = true;
  /** A subscriber acts in the middle of a change, where snapshots are not all new yet. */
  let isNested = false;
  /** How many calls that close a layer are running: a blocker they ask is asked at once. */
  let closingNow = 0;
  const calling = <T>(work: () => T): T => {
    closingNow++;
    try {
      return work();
    } finally {
      closingNow--;
    }
  };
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
    const keeps = stack.options.gcTime;
    tell({ is: "stack", stack: id, serial: !!scope, advances, keeps, parent });
    const mine = stack;
    // One that may throw, then the one that looks and acts, then one beside it.
    mine.subscribe(() => boom("subscribe"));
    mine.subscribe(() => {
      for (const s of mine.getSnapshot()) shown.add(s.id);
      tell({ is: "see", at: clock.now, stack: id, view: viewOf(mine) });
      const does = listener;
      listener = undefined;
      if (!does) return;
      const wasNested = isNested;
      isNested = true;
      try {
        act(does);
      } finally {
        isNested = wasNested;
      }
    });
    mine.subscribe(() =>
      tell({
        is: "see",
        at: clock.now,
        stack: id,
        view: viewOf(mine),
        second: true,
      }),
    );
    return mine;
  };
  stackOf("one");
  stackOf("two");

  const openOn = (
    stack: AnyStack,
    a: {
      key: 0 | 1;
      upsert: boolean;
      load?: Load;
      enter?: number;
      exit: number;
    },
    parent?: { stack: AnyStack; id: string },
  ) => {
    // Asked before the call: a listener may close the parent while `open` runs.
    const there = parent && viewOf(parent.stack);
    const isLate =
      there !== undefined &&
      ![...there.mounted, ...there.waiting].some(
        (s) => s.id === parent!.id && s.phase !== "dismissed",
      );
    const key = ["k", a.key];
    const v = next();
    const isAlone = !listener && !isNested;
    const isJudged = a.upsert && isAlone;
    if (isJudged) look("now");
    // Stays empty if `open` throws: the layer is there, and nobody has it.
    const mine: { layer?: AnyLayer } = {};
    const fail = (signal: AbortSignal, error: Error) => {
      // If `open` has thrown, nobody waits for this layer, and its end is not stray.
      for (const s of stack.getSnapshot())
        void stack.getLayer(s.id)!.promise.promise.catch(() => {});
      if (mine.layer && !signal.aborted)
        tell({ is: "failed", layer: mine.layer.id, error: error.message });
    };
    const failure = () => new Error(`load#${next()}`);
    const load = a.load === undefined || a.load === "no" ? undefined : next();
    const called = () => tell({ is: "loading", load: load! });
    const loadFn =
      a.load === "asks"
        ? ({ signal }: { signal: AbortSignal }) =>
            new Promise<string>((resolve, reject) => {
              called();
              loads.push({
                layer: () => mine.layer,
                end: (ok) => {
                  if (!ok) {
                    const error = failure();
                    fail(signal, error);
                    return reject(error);
                  }
                  if (!mine.layer) return resolve(undefined as never);
                  const data = `data#${next()}`;
                  tell({
                    is: "loaded",
                    layer: mine.layer.id,
                    key: keySignature(key),
                    data,
                  });
                  resolve(data);
                },
              });
            })
        : a.load === "throws"
          ? ({ signal }: { signal: AbortSignal }) => {
              called();
              const error = failure();
              // The layer is there once `open` has returned.
              queueMicrotask(() => fail(signal, error));
              throw error;
            }
          : undefined;
    const phases = () =>
      new Map(
        [...viewOf(stack).mounted, ...viewOf(stack).waiting].map((s) => [
          s.id,
          s.phase,
        ]),
      );
    const before = phases();
    const layer: AnyLayer = stack.open({
      key,
      payload: { v },
      upsert: a.upsert,
      enteringDelay: a.enter,
      exitingDelay: a.exit,
      loadFn,
    });
    mine.layer = layer;
    if (!layers.some((l) => l.layer === layer))
      layers.push({ layer, stack, key });
    const call = next();
    tell({
      is: "call",
      call,
      stack: stack.id,
      isLate,
      load,
      isAlone,
      key: keySignature(key),
      layer: layer.id,
      exit: layer.exitingDelay,
      // A layer that was there keeps its load, unless that one has failed.
      loads:
        loadFn !== undefined && (before.get(layer.id) ?? "error") === "error",
    });
    layer.promise.promise.then(
      (answer) => tell({ is: "settled", call, answer }),
      (error: Error) =>
        tell({
          is: "settled",
          call,
          error: isLayerCancelledError(error)
            ? `cancelled: ${error.reason}`
            : error.message,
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

  /** A call that has thrown the error of a listener, or whose promise has rejected with it. */
  const escaped = (by: string) => (error: Error) => {
    if (error.message !== BOOM) throw error;
    tell({ is: "escaped", by });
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
    try {
      work();
    } catch (error) {
      escaped(what)(error as Error);
    }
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

  /** Asks all of a stack to close, and writes down what that does to each of them. */
  const dismissAll = (
    stack: AnyStack,
    mode: DismissAllMode,
    by?: { from: number; waits: boolean; isAfterAwait: boolean },
  ): Promise<void> => {
    const { mounted, waiting } = openIn(stack);
    const answer = next();
    // The queue is drained without mounting and without asking.
    const drained = closing({
      layers: waiting,
      answer,
      force: true,
      drains: true,
    });
    const done = closing({
      layers: mounted,
      answer,
      force: mode === "force",
      sweeps: stack.id,
      ...by,
    });
    const closed = calling(() => stack.dismissAll(answer, { mode })).then(
      () => done(),
      escaped("dismissAll"),
    );
    drained();
    return closed;
  };

  /** What a blocker that is asked about `of` closes. */
  const closeFrom = (
    of: AnyLayer,
    { to, how }: Closes,
    by: { from: number; waits: boolean; isAfterAwait: boolean },
  ): Promise<unknown> | undefined => {
    const here = layers.filter(({ layer }) => isHere(layer.id));
    const pool = to !== "own" && to < 6 && here.length > 0 ? here : layers;
    const picked =
      to === "own"
        ? layers.find((l) => l.layer === of)
        : pool[to % (pool.length || 1)];
    if (!picked) return;
    const { layer, stack } = picked;
    if (how === "dismissAll") return dismissAll(stack, "skipBlocked", by);
    const answer = next();
    const force = how === "force";
    const done = closing({ layers: [layer.id], answer, force, ...by });
    return calling(() => stack.dismiss(layer, answer, { force })).then(
      done,
      escaped("dismiss"),
    );
  };

  const addBlocker = (
    layer: AnyLayer,
    stack: AnyStack,
    where: "layer" | "stack",
    says: "asks" | "yes" | "no" | "throws",
    closes?: Closes,
  ) => {
    // Only once, or two of them could close each other's layers for ever.
    let toClose = closes;
    const blocker = next();
    const ask = (of: AnyLayer): boolean | Promise<boolean> => {
      const id = next();
      tell({
        is: "asked",
        ask: id,
        layer: of.id,
        isGone: of.state.phase === "dismissed",
        blocker,
      });
      const isAfterAwait = says === "asks" || closingNow === 0;
      const decide = (how: "yes" | "no" | "throws") => {
        tell({ is: "decided", ask: id, allow: how === "yes" });
        if (how === "throws") throw new Error("blocker");
        return how === "yes";
      };
      const answer = (how: "yes" | "no" | "throws") => {
        const does = toClose;
        toClose = undefined;
        if (!does) return decide(how);
        const { waits } = does;
        // Its own layer it can close from anywhere in the line: a hang there isn't #149.
        const isOwn = does.to === "own" && does.how !== "dismissAll";
        const closed = closeFrom(of, does, {
          from: id,
          waits,
          isAfterAwait: says === "asks" || (isAfterAwait && !isOwn),
        });
        return waits && closed ? closed.then(() => decide(how)) : decide(how);
      };
      if (isWinding) return decide("yes");
      if (says !== "asks") return answer(says);
      return new Promise((resolve, reject) =>
        asks.push({
          id,
          layer: of,
          isToClose: !!toClose,
          say: (how) => {
            try {
              resolve(answer(how));
            } catch (error) {
              reject(error as Error);
            }
          },
        }),
      );
    };
    unblocks.push(
      where === "layer"
        ? layer.addBlocker(() => ask(layer))
        : stack.addBlocker((state) =>
            // `getLayer` misses a waiting layer, `layers` one that is just being opened.
            ask(
              stack.getLayer(state.id) ??
                layers.find((l) => l.layer.id === state.id)?.layer ??
                layer,
            ),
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
    if (action.do === "throws") {
      isThrowing = action.from;
      return;
    }
    if (action.do === "unblock") {
      tell({ is: "unblocked" });
      return void unblocks.splice(action.of % (unblocks.length || 1), 1)[0]?.();
    }
    if (action.do === "cancelAll" || action.do === "dismissAll") {
      const stack = [...stacks.values()][action.stack % stacks.size]!;
      if (action.do === "cancelAll") {
        const { mounted, waiting } = openIn(stack);
        const done = closing({
          layers: [...mounted, ...waiting],
          cancel: true,
          drains: true,
        });
        void stack.cancelAll().catch(escaped("cancelAll"));
        return done();
      }
      return void dismissAll(stack, action.mode);
    }
    if (action.do === "answer") {
      const [ask] = asks.splice(action.of % (asks.length || 1), 1);
      if (!ask) return;
      // What its blocker closes now may change a stack.
      if (ask.isToClose) return ask.say(action.says);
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
      const loading = load.layer();
      if (!loading) return load.end(action.ok);
      return onLayer(loading, "a late load", () => load.end(action.ok), true);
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
        // A call context exists for a layer that has been on screen. By hand, a group
        // can also be made with the id of one that waits.
        if (!shown.has(layer.id) && !openIn(stack).waiting.includes(layer.id))
          return;
        let group = parents.get(layer.id);
        if (!group) {
          const parent = { stackId: stack.id, layerId: layer.id };
          createLayerGroup(client, parent);
          group = {
            child: stackOf(childStackId(parent), layer.id),
            parent: { stack, id: layer.id },
          };
          parents.set(layer.id, group);
        }
        return openOn(group.child, action, group.parent);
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
        const answer = action.silent ? undefined : next();
        const aimed = by === "key" ? onScreen(stack, key) : layer.id;
        const done = closing({
          layers: aimed ? [aimed] : [],
          answer,
          force,
        });
        const closed = calling(() =>
          by === "layer"
            ? stack.dismiss(layer, answer, { force })
            : handle.dismiss(answer, {
                force,
                ...(by === "id" && { id: layer.id }),
              }),
        );
        return void closed.then(done, escaped("dismiss"));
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
          drains: true,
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
        return addBlocker(
          layer,
          stack,
          action.where,
          action.says,
          action.closes,
        );
      }
    }
  }

  /** Everybody agrees, every load ends, and what is on screen is closed. */
  const windDown = async () => {
    isWinding = true;
    listener = undefined;
    isThrowing = undefined;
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
        void calling(() => stack.dismiss(layer, answer)).then(
          done,
          escaped("dismiss"),
        );
      }
      await rest();
    }
    await rest("end");
  };

  try {
    for (const action of actions) {
      // Without a `rest`, the next action is in the same tick.
      try {
        const wait = act(action);
        if (wait) await wait;
      } catch (error) {
        escaped(action.do)(error as Error);
      }
      look("now");
      if (action.rest) await rest();
      isQuiet = action.rest;
    }
    await windDown();
    return facts;
  } finally {
    // A listener that threw leaves others in line, for the next batch of anybody.
    isThrowing = undefined;
    notifyManager.batch(() => {});
    clock.giveBack();
  }
}
