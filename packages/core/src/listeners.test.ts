import { expect, it } from "bun:test";

import { LayerClient, LayerStack, notifyManager } from "./index";

/**
 * Runs `run`, and returns the errors that show up as uncaught ones. Bun fails a test for a
 * real one, also if somebody listens for it, so they are caught in the microtask.
 */
async function uncaught(run: () => Promise<void> | void): Promise<unknown[]> {
  const seen: unknown[] = [];
  const original = globalThis.queueMicrotask;
  globalThis.queueMicrotask = (callback) =>
    original(() => {
      try {
        callback();
      } catch (error) {
        seen.push(error);
      }
    });
  try {
    await run();
    await new Promise((r) => setTimeout(r));
  } finally {
    globalThis.queueMicrotask = original;
  }
  return seen;
}

const boom = new Error("boom");
const throwing = () => {
  throw boom;
};

it("a listener that throws keeps nothing from working, and no other listener from being called", async () => {
  const stack = new LayerStack<{ n: number }, string>("s", {
    scope: { strategy: "serial" },
  });
  let calls = 0;
  let expected = 0;
  stack.subscribe(throwing);
  stack.subscribe(() => void calls++);
  const heard = () => {
    expect(calls).toBeGreaterThan(expected);
    expected = calls;
  };
  const errors = await uncaught(async () => {
    const layer = stack.open({ key: ["a"], payload: { n: 1 } });
    heard();
    const waiting = stack.open({ key: ["b"], payload: { n: 1 } });
    heard();
    stack.update(layer, { n: 2 });
    heard();
    expect(stack.getSnapshot()[0]?.payload).toEqual({ n: 2 });
    expect(stack.cancelQueued(["b"], "no")).toBe(true);
    heard();
    expect(await waiting.promise.promise).toBe("no");
    expect(await stack.dismiss(layer, "yes")).toBe(true);
    heard();
    expect(await layer.promise.promise).toBe("yes");
    expect(stack.getSnapshot()).toEqual([]);
  });
  expect(errors.length).toBeGreaterThan(0);
  expect(new Set(errors)).toEqual(new Set([boom]));
});

it("a listener that throws outside a batch does not stop the others", async () => {
  const seen: string[] = [];
  const errors = await uncaught(() => {
    for (const listener of [throwing, () => void seen.push("next")])
      expect(notifyManager.batchCalls(listener)).not.toThrow();
  });
  expect(seen).toEqual(["next"]);
  expect(errors).toEqual([boom]);
});

it("a listener of new stacks that throws does not stop the first open", async () => {
  const client = new LayerClient();
  const seen: string[] = [];
  client.subscribeStacks(throwing);
  client.subscribeStacks((id) => void seen.push(id));
  const errors = await uncaught(async () => {
    const answer = client.open({ key: ["a"], payload: 1 });
    await client.dismissAll("default");
    await answer;
  });
  expect(seen).toEqual(["default"]);
  expect(errors).toEqual([boom]);
});
