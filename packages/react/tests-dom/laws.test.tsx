/**
 * The rules of Layers, held against `AppLayer`s that mount, share, swap, hide and go,
 * with and without StrictMode. docs/architecture.md § The rules that always hold.
 * The adapter and the core are the built ones, so build before this runs.
 */
import { keySignature, LayerClient } from "@stainless-code/layers";
import type { LayerStack, StackOptions } from "@stainless-code/layers";
import { createStackHook } from "@stainless-code/react-layers";
import { act, cleanup, render } from "@testing-library/react";
import fc from "fast-check";
import { Activity, StrictMode } from "react";
import { afterAll, beforeAll, describe, it, vi } from "vitest";

import { judge, report, viewOf } from "../../core/laws/rules";
import type { Fact } from "../../core/laws/rules";

interface Setup {
  strict: boolean;
  scope: "parallel" | "block" | "advance";
}

/** Actions without `rest` go into the same render as the next one. */
type Action = { rest: boolean } & (
  | {
      do: "mount";
      key: 0 | 1;
      open: boolean;
      upsert: boolean;
      load: boolean;
      exit: 0 | 10;
      at: number;
    }
  | { do: "toggle" | "unmount" | "hide"; of: number }
  /** Another component takes its place, in the same render. */
  | { do: "replace"; of: number; key: 0 | 1; upsert: boolean }
  | { do: "reorder" }
  /** Somebody closes what is on screen, with an answer unless `silent`. */
  | { do: "end"; of: number; silent?: boolean }
  | { do: "pass" }
  | { do: "dismissAll" | "cancelAll" }
  | { do: "block"; says: "asks" | "yes" | "no" }
  | { do: "answer"; of: number; says: "yes" | "no" }
  | { do: "load"; of: number; ok: boolean }
);

interface History {
  setup: Setup;
  actions: Action[];
}

interface Item {
  app: number;
  key: 0 | 1;
  open: boolean;
  hidden: boolean;
  upsert: boolean;
  load: boolean;
  exit: 0 | 10;
}

const SCOPE: Record<Setup["scope"], StackOptions> = {
  parallel: {},
  block: { scope: { strategy: "serial" } },
  advance: { scope: { strategy: "serial", onLoadError: "advance" } },
};
const { StackProvider, AppLayer } = createStackHook({ stack: "modal" });

async function play({ setup, actions }: History): Promise<Fact[]> {
  const facts: Fact[] = [];
  const tell = (fact: Fact) => void facts.push(fact);
  const client = new LayerClient({
    defaultStackOptions: { modal: SCOPE[setup.scope] },
  });
  const stack = client.getStack("modal") as unknown as LayerStack<
    { by: number; v: number },
    number | undefined
  >;
  const asks: ((allow: boolean) => void)[] = [];
  const loads: ((ok: boolean) => void)[] = [];
  const layerOf = new Map<number, string>();
  // A load belongs to the layer whose signal it got.
  const signals = new WeakMap<AbortSignal, string>();
  let items: Item[] = [];
  let apps = 0;
  let numbers = 0;
  let now = 0;
  let isWinding = false;
  const pass = () => {
    now += 10;
    vi.advanceTimersByTime(10);
  };

  tell({
    is: "stack",
    stack: "modal",
    serial: setup.scope !== "parallel",
    advances: setup.scope === "advance",
  });
  // The one that the judge looks with, and one beside it.
  for (const second of [false, true])
    stack.subscribe(() =>
      tell({
        is: "see",
        at: now,
        stack: "modal",
        view: viewOf(stack),
        second,
      }),
    );
  // Which layer each AppLayer gets, by the number it puts into its payload.
  const open = stack.open.bind(stack);
  stack.open = (opts) => {
    const layer = open(opts);
    layerOf.set(opts.payload.by, layer.id);
    signals.set(layer.abortController.signal, layer.id);
    tell({
      is: "shows",
      app: opts.payload.by,
      layer: layer.id,
      exit: layer.exitingDelay,
    });
    return layer;
  };

  const loadFn = ({ signal }: { signal: AbortSignal }) =>
    new Promise<string>((resolve, reject) => {
      loads.push((ok) => {
        const layer = signals.get(signal)!;
        const data = `data#${++numbers}`;
        if (ok) {
          const key = stack.getLayer(layer)?.key;
          if (key) {
            tell({ is: "loaded", layer, key: keySignature(key), data });
          }
          return resolve(data);
        }
        const error = `load#${numbers}`;
        tell({ is: "failed", layer, error });
        reject(new Error(error));
      });
    });
  const tree = () => {
    const app = (
      <StackProvider client={client}>
        {items.map((item) => (
          <Activity key={item.app} mode={item.hidden ? "hidden" : "visible"}>
            <AppLayer<{ by: number; v: number }, number | undefined>
              options={{
                key: ["k", item.key],
                upsert: item.upsert,
                loadFn: item.load ? loadFn : undefined,
                exitingDelay: item.exit,
              }}
              open={item.open}
              payload={{ by: item.app, v: item.app }}
              onResolved={(answer) =>
                tell({ is: "told", app: item.app, answer })
              }
            />
          </Activity>
        ))}
      </StackProvider>
    );
    return setup.strict ? <StrictMode>{app}</StrictMode> : app;
  };

  const closing = (
    what: Omit<Extract<Fact, { is: "close" }>, "is" | "close">,
  ) => {
    const close = ++numbers;
    tell({ is: "close", close, ...what });
    return (result?: boolean) => tell({ is: "done", close, result });
  };
  const onScreen = () =>
    stack.getSnapshot().filter((s) => s.phase !== "dismissed");
  const everything = () =>
    [...stack.getSnapshot(), ...stack.getQueuedSnapshot()].map((s) => s.id);
  const dismiss = (id: string, silent?: boolean) => {
    const answer = silent ? undefined : ++numbers;
    const done = closing({ layers: [id], answer });
    void stack.dismiss(stack.getLayer(id)!, answer).then(done);
  };

  function apply(action: Action) {
    const item = "of" in action ? items[action.of % items.length] : undefined;
    const swap = (next: Partial<Item>) =>
      (items = items.map((it) => (it === item ? { ...it, ...next } : it)));
    switch (action.do) {
      case "mount": {
        if (items.length === 4) return;
        const { key, upsert, load, at } = action;
        items = items.toSpliced(at % (items.length + 1), 0, {
          app: ++apps,
          key,
          open: action.open,
          hidden: false,
          upsert,
          load,
          exit: action.exit,
        });
        return;
      }
      case "toggle": {
        return item && swap({ open: !item.open });
      }
      case "hide": {
        return item && swap({ hidden: !item.hidden });
      }
      case "unmount": {
        return (items = items.filter((it) => it !== item));
      }
      case "replace": {
        const { key, upsert } = action;
        return swap({
          app: ++apps,
          key,
          upsert,
          open: true,
          hidden: false,
        });
      }
      case "reorder": {
        return (items = items.toReversed());
      }
      case "end": {
        const shown = onScreen();
        const picked = shown[action.of % shown.length];
        return picked && dismiss(picked.id, action.silent);
      }
      case "pass": {
        return pass();
      }
      case "cancelAll": {
        const done = closing({ layers: everything(), cancel: true });
        void stack.cancelAll();
        return done();
      }
      case "dismissAll": {
        const answer = ++numbers;
        // The queue is drained without asking.
        const waiting = stack.getQueuedSnapshot().map((s) => s.id);
        const drained = closing({ layers: waiting, answer, force: true });
        const mounted = stack.getSnapshot().map((s) => s.id);
        const done = closing({ layers: mounted, answer, sweeps: "modal" });
        void stack.dismissAll(answer).then(() => done());
        return drained();
      }
      case "block": {
        const { says } = action;
        return void stack.addBlocker((state) => {
          const ask = ++numbers;
          tell({ is: "asked", ask, layer: state.id, isGone: false });
          const decide = (allow: boolean) => {
            tell({ is: "decided", ask, allow });
            return allow;
          };
          if (isWinding || says !== "asks")
            return decide(isWinding || says === "yes");
          return new Promise<boolean>((resolve) =>
            asks.push((allow) => resolve(decide(allow))),
          );
        });
      }
      case "answer": {
        return asks.splice(action.of % (asks.length || 1), 1)[0]?.(
          action.says === "yes",
        );
      }
      case "load": {
        return loads.splice(action.of % (loads.length || 1), 1)[0]?.(action.ok);
      }
    }
  }

  const { rerender } = render(tree());
  /** One render, with all that the batch changes. */
  const step = async (batch: () => void, is: "rest" | "end") => {
    await act(async () => {
      const before = items;
      batch();
      for (const item of before) {
        const now = items.find((it) => it.app === item.app);
        if (!item.open || item.hidden || (now?.open && !now.hidden)) continue;
        const id = layerOf.get(item.app);
        if (!id) continue;
        tell({ is: "lets go", app: item.app, isClosed: now?.open === false });
        closing({ layers: [id], byApp: true })();
      }
      rerender(tree());
      await new Promise((resolve) => void setImmediate(resolve));
    });
    tell({ is, at: now, views: { modal: viewOf(stack) } });
  };

  let batch: Action[] = [];
  for (const action of actions) {
    batch.push(action);
    if (!action.rest) continue;
    await step(() => batch.forEach(apply), "rest");
    batch = [];
  }
  await step(() => batch.forEach(apply), "rest");

  // Every blocker agrees, every load ends, every component goes, and the rest is closed.
  isWinding = true;
  for (let round = 0; round < 12; round++) {
    await step(() => {
      for (const load of loads.splice(0)) load(true);
      for (const ask of asks.splice(0)) ask(true);
      items = [];
      pass();
    }, "rest");
    if (everything().length === 0) break;
    await step(() => onScreen().forEach((s) => dismiss(s.id)), "rest");
  }
  await step(() => {}, "end");
  cleanup();
  return facts;
}

const one = fc.constantFrom;
const of = fc.nat(5);
const often = fc.boolean();
const act_ = (
  weight: number,
  shape: Record<string, fc.Arbitrary<unknown>>,
) => ({
  weight,
  arbitrary: fc.record({
    rest: one(true, true, true, false),
    ...shape,
  }) as unknown as fc.Arbitrary<Action>,
});
const shared = { key: one(0, 0, 1), upsert: often };
const HISTORIES: fc.Arbitrary<History> = fc.record({
  setup: fc.record({
    strict: often,
    scope: one("parallel", "block", "block", "advance"),
  }) as fc.Arbitrary<Setup>,
  actions: fc.array(
    fc.oneof(
      act_(8, {
        do: one("mount"),
        open: one(true, true, false),
        load: one(false, false, false, true),
        exit: one(0, 0, 10),
        at: of,
        ...shared,
      }),
      act_(4, { do: one("toggle"), of }),
      act_(3, { do: one("unmount"), of }),
      act_(2, { do: one("replace"), of, ...shared }),
      act_(1, { do: one("reorder", "hide"), of }),
      act_(3, { do: one("end"), of, silent: one(false, false, false, true) }),
      act_(2, { do: one("pass") }),
      act_(1, { do: one("dismissAll", "cancelAll") }),
      act_(3, { do: one("block"), says: one("asks", "asks", "yes", "no") }),
      act_(4, { do: one("answer"), of, says: one("yes", "yes", "no") }),
      act_(2, { do: one("load"), of, ok: often }),
    ),
    { maxLength: 14, size: "max" },
  ),
});

const { LAWS_RUNS, LAWS_HISTORY, LAWS_SEED } = process.env;
const COMMAND = "bun run --cwd packages/react test:dom laws";

async function check(history: History) {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const facts = await play(history).finally(() => vi.useRealTimers());
  const [broken] = judge(facts);
  if (broken)
    throw report(broken, history, COMMAND, LAWS_HISTORY ? facts : undefined);
}

/** A failed load of an `AppLayer` is an unhandled rejection on purpose. */
const listeners: NodeJS.UnhandledRejectionListener[] = [];
const onUnhandled = (reason: unknown) => {
  if (!(reason instanceof Error && reason.message.startsWith("load#")))
    throw reason;
};
beforeAll(() => {
  listeners.push(...process.listeners("unhandledRejection"));
  process.removeAllListeners("unhandledRejection");
  process.on("unhandledRejection", onUnhandled);
});
afterAll(() => {
  process.off("unhandledRejection", onUnhandled);
  for (const listener of listeners) process.on("unhandledRejection", listener);
});

describe("the rules of Layers, with AppLayer", () => {
  if (LAWS_HISTORY) {
    it("hold for LAWS_HISTORY", () =>
      check(JSON.parse(LAWS_HISTORY) as History));
    return;
  }

  it("hold for generated histories", async () => {
    // The same ones each time, so that no pull request fails by chance.
    const options = LAWS_RUNS
      ? {
          numRuns: Number(LAWS_RUNS),
          ...(LAWS_SEED && { seed: Number(LAWS_SEED) }),
        }
      : { numRuns: 2000, seed: 1 };
    const { errorInstance, numRuns } = await fc.check(
      fc.asyncProperty(HISTORIES, check),
      options,
    );
    if (!errorInstance) return;
    (errorInstance as Error).message += `\nFound by history ${numRuns}.`;
    throw errorInstance;
  }, 3_600_000);
});
