import { describe, expect, it, mock } from "bun:test";
import { runInNewContext } from "node:vm";

import {
  isLayerCancelledError,
  isLayerKeyError,
  isPayloadValidationError,
  LayerCancelledError,
  LayerKeyError,
  PayloadValidationError,
} from "./errors";
import type { Layer } from "./layer";
import { LayerClient } from "./layerClient";
import { layerOptions } from "./layerOptions";
import { LayerStack } from "./layerStack";
import { notifyManager } from "./notifyManager";
import type { StackOptions } from "./types";
import {
  assertLayerKey,
  hashKey,
  keySignature,
  shallowArrayEqual,
} from "./utils";

describe("hashKey / keySignature", () => {
  it("is stable across key-object key order", () => {
    expect(hashKey(["a", { b: 1, a: 2 }])).toBe(hashKey(["a", { a: 2, b: 1 }]));
  });
  it("distinguishes different keys", () => {
    expect(keySignature(["confirm", "x"])).not.toBe(
      keySignature(["confirm", "y"]),
    );
  });
  it("accepts JSON-safe primitives, arrays, and plain objects", () => {
    expect(() =>
      assertLayerKey(["modal", 1, true, null, { nested: ["a", 2] }]),
    ).not.toThrow();
    expect(hashKey([])).toBe("[]");
    expect(hashKey([["a"]])).toBe(JSON.stringify([["a"]]));
    expect(hashKey(["modal", 1, true, null])).toBe(
      JSON.stringify(["modal", 1, true, null]),
    );
    const nullProto = Object.create(null) as Record<string, unknown>;
    nullProto.id = 1;
    expect(hashKey([nullProto])).toBe(JSON.stringify([{ id: 1 }]));
  });
  it("accepts shared object refs (DAGs), not only trees", () => {
    const shared = { id: 1 };
    expect(hashKey([{ x: shared, y: shared }])).toBe(
      JSON.stringify([{ x: { id: 1 }, y: { id: 1 } }]),
    );
    expect(hashKey([shared, shared])).toBe(
      JSON.stringify([{ id: 1 }, { id: 1 }]),
    );
  });
  it("preserves own __proto__ keys in the hash (no prototype clobber)", () => {
    const withProto = JSON.parse('{"__proto__":{"a":1}}') as Record<
      string,
      unknown
    >;
    expect(hashKey([withProto])).not.toBe(hashKey([{}]));
    expect(hashKey([withProto])).toBe(JSON.stringify([withProto]));
  });
  it("rejects undefined, non-finite numbers, bigint, and non-plain objects", () => {
    const cases: Array<{ key: unknown; pathHint: string }> = [
      { key: [undefined], pathHint: "key[0]" },
      { key: [{ a: undefined }], pathHint: "key[0].a" },
      { key: [NaN], pathHint: "key[0]" },
      { key: [Infinity], pathHint: "key[0]" },
      { key: [-Infinity], pathHint: "key[0]" },
      { key: [1n], pathHint: "key[0]" },
      { key: [() => {}], pathHint: "key[0]" },
      { key: [new Date()], pathHint: "key[0]" },
      { key: [Symbol("x")], pathHint: "key[0]" },
    ];
    for (const { key, pathHint } of cases) {
      expect(() => hashKey(key as never)).toThrow(LayerKeyError);
      try {
        hashKey(key as never);
      } catch (error) {
        expect(isLayerKeyError(error)).toBe(true);
        if (isLayerKeyError(error)) {
          expect(error.message).toContain(pathHint);
        }
      }
    }
  });
  it("rejects cyclic structures", () => {
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    expect(() => hashKey([cyclic])).toThrow(LayerKeyError);
  });
  it("null is accepted; undefined throws (no longer collide)", () => {
    expect(hashKey([null])).toBe(JSON.stringify([null]));
    expect(() => hashKey([undefined])).toThrow(LayerKeyError);
  });
});

describe("shallowArrayEqual", () => {
  it("treats equal element refs as equal even when the array is new", () => {
    const a = { id: 1 };
    const b = { id: 2 };
    expect(shallowArrayEqual([a, b], [a, b])).toBe(true);
    expect(shallowArrayEqual([a, b], [a, { id: 2 }])).toBe(false);
  });
});

describe("LayerStack — basics", () => {
  it("open/find/cancelQueued throw LayerKeyError synchronously for non-JSON-safe keys", () => {
    const stack = new LayerStack("s");
    expect(() =>
      stack.open({
        key: [undefined],
        payload: {},
      }),
    ).toThrow(LayerKeyError);
    expect(() => stack.find([undefined])).toThrow(LayerKeyError);
    expect(() => stack.cancelQueued([undefined], undefined)).toThrow(
      LayerKeyError,
    );
  });

  it("open pushes, indexes, and goes active without loadFn", () => {
    const stack = new LayerStack<{ n: number }, void>("s");
    stack.open({ key: ["a"], payload: { n: 1 } });
    stack.open({ key: ["b"], payload: { n: 2 } });
    const snap = stack.getSnapshot();
    expect(snap).toHaveLength(2);
    expect(snap[0]?.index).toBe(0);
    expect(snap[1]?.index).toBe(1);
    expect(snap[1]?.stackSize).toBe(2);
    expect(snap[0]?.phase).toBe("active");
    expect(snap[0]?.transition).toBe("settled");
  });

  it("upsert reuses an existing key and merges payload", () => {
    const stack = new LayerStack<{ msg: string }, void>("s");
    stack.open({ key: ["toast"], payload: { msg: "a" }, upsert: true });
    stack.open({ key: ["toast"], payload: { msg: "b" }, upsert: true });
    const snap = stack.getSnapshot();
    expect(snap).toHaveLength(1);
    expect(snap[0]?.payload.msg).toBe("b");
  });

  it("onLayerDismiss fires with the layer when dismiss is called", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const layer = stack.open({ key: ["c"], payload: { n: 1 } });
    let dismissed: typeof layer | undefined;
    stack.onLayerDismiss = (l) => {
      dismissed = l;
    };
    await stack.dismiss(layer, true);
    expect(dismissed).toBe(layer);
  });

  it("dismiss resolves the caller promise and removes the layer", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const layer = stack.open({ key: ["c"], payload: { n: 1 } });
    const pending = layer.promise.promise;
    await stack.dismiss(layer, true);
    expect(await pending).toBe(true);
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("update patches payload live", () => {
    const stack = new LayerStack<{ msg: string }, void>("s");
    const layer = stack.open({ key: ["t"], payload: { msg: "a" } });
    stack.update(layer, { msg: "b" });
    expect(stack.getSnapshot()[0]?.payload.msg).toBe("b");
  });

  it("setRunning flips actionStatus on the snapshot", () => {
    const stack = new LayerStack<{ n: number }, void>("s");
    const layer = stack.open({ key: ["r"], payload: { n: 1 } });
    expect(stack.getSnapshot()[0]?.actionStatus).toBe("idle");
    stack.setRunning(layer, true);
    expect(stack.getSnapshot()[0]?.actionStatus).toBe("running");
    stack.setRunning(layer, false);
    expect(stack.getSnapshot()[0]?.actionStatus).toBe("idle");
  });

  it("notify batches multiple mutations into one listener call", () => {
    const stack = new LayerStack<{ n: number }, void>("s");
    let calls = 0;
    stack.subscribe(() => {
      calls++;
    });
    notifyManager.batch(() => {
      stack.open({ key: ["a"], payload: { n: 1 } });
      stack.open({ key: ["b"], payload: { n: 2 } });
    });
    expect(calls).toBe(1);
  });

  it("no-op mutations do not notify subscribers", () => {
    const stack = new LayerStack<{ msg: string }, void>("s");
    const layer = stack.open({ key: ["n"], payload: { msg: "a" } });
    let calls = 0;
    stack.subscribe(() => {
      calls++;
    });
    stack.setRunning(layer, false);
    expect(calls).toBe(0);
    stack.setRunning(layer, true);
    expect(calls).toBe(1);
    stack.setRunning(layer, true);
    expect(calls).toBe(1);
  });
});

describe("LayerStack — instance identity", () => {
  it("parallel stack: same key twice yields distinct ids; dismiss removes one", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const first = stack.open({ key: ["dup"], payload: { n: 1 } });
    const second = stack.open({ key: ["dup"], payload: { n: 2 } });
    const snap = stack.getSnapshot();
    expect(snap).toHaveLength(2);
    expect(snap[0]?.id).not.toBe(snap[1]?.id);
    expect(snap[0]?.id).toMatch(/^[^#]+#\d+$/);
    expect(snap[1]?.id).toMatch(/^[^#]+#\d+$/);

    await stack.dismiss(first, true);
    expect(stack.getSnapshot()).toHaveLength(1);
    expect(stack.getSnapshot()[0]?.payload.n).toBe(2);
    expect(stack.getLayer(second.id)).toBe(second);
    expect(stack.find(["dup"])).toBe(second);

    const pending = second.promise.promise;
    await stack.dismiss(second, false);
    expect(await pending).toBe(false);
  });

  it("upsert still merges by key when same key opened twice", () => {
    const stack = new LayerStack<{ msg: string }, void>("s");
    stack.open({ key: ["toast"], payload: { msg: "a" }, upsert: true });
    stack.open({ key: ["toast"], payload: { msg: "b" }, upsert: true });
    const snap = stack.getSnapshot();
    expect(snap).toHaveLength(1);
    expect(snap[0]?.payload.msg).toBe("b");
  });

  it("upsert while the same-key layer leaves opens a new layer", async () => {
    const stack = new LayerStack<{ msg: string }, number>("s");
    const first = stack.open({
      key: ["toast"],
      payload: { msg: "a" },
      upsert: true,
      exitingDelay: 50,
    });
    await stack.dismiss(first, 1);
    const second = stack.open({
      key: ["toast"],
      payload: { msg: "b" },
      upsert: true,
    });
    expect(second).not.toBe(first);
    expect(first.state.payload.msg).toBe("a");
    expect(second.promise.settled).toBe(false);

    stack.settle(first);
    expect(stack.getSnapshot().map((l) => l.payload.msg)).toEqual(["b"]);
    await stack.dismiss(second, 2);
    expect(await first.promise.promise).toBe(1);
    expect(await second.promise.promise).toBe(2);
  });

  it("find prefers a live layer over a leaving one above it", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const first = stack.open({ key: ["dup"], payload: { n: 1 } });
    const second = stack.open({
      key: ["dup"],
      payload: { n: 2 },
      exitingDelay: 50,
    });
    await stack.dismiss(second, true);
    expect(stack.find(["dup"])).toBe(first);
    await stack.dismiss(first, true);
    expect(stack.find(["dup"])).toBe(second);
    stack.settle(second);
  });
});

describe("LayerStack — loadFn", () => {
  it("pending → active with data on success", async () => {
    const stack = new LayerStack<{ id: number }, void, Error, string>("s");
    const layer = stack.open({
      key: ["d"],
      payload: { id: 1 },
      loadFn: async () => "loaded",
    });
    expect(stack.getSnapshot()[0]?.phase).toBe("pending");
    await Promise.resolve();
    await Promise.resolve();
    expect(stack.getSnapshot()[0]?.phase).toBe("active");
    expect(stack.getSnapshot()[0]?.data).toBe("loaded");
    void layer;
  });

  it("error phase + rejects the promise on throw", async () => {
    const stack = new LayerStack<{ id: number }, void, Error, string>("s");
    const layer = stack.open({
      key: ["e"],
      payload: { id: 1 },
      loadFn: async () => {
        throw new Error("boom");
      },
    });
    await expect(layer.promise.promise).rejects.toThrow("boom");
    expect(stack.getSnapshot()[0]?.phase).toBe("error");
    expect(stack.getSnapshot()[0]?.error?.message).toBe("boom");
  });

  it("cancel: dismiss during pending aborts and ignores late resolution", async () => {
    let resolved = false;
    const stack = new LayerStack<{ id: number }, boolean, Error, string>("s");
    const layer = stack.open({
      key: ["f"],
      payload: { id: 1 },
      loadFn: async ({ signal }) => {
        await new Promise<void>((r) => setTimeout(r, 5));
        if (signal.aborted) {
          return "";
        }
        resolved = true;
        return "late";
      },
    });
    await stack.dismiss(layer, false);
    await new Promise<void>((r) => setTimeout(r, 10));
    expect(resolved).toBe(false);
    expect(stack.getSnapshot()).toHaveLength(0);
  });
});

describe("LayerStack — scope serial", () => {
  it("queues the second open behind an active layer; activates on dismiss", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s", {
      scope: { strategy: "serial" },
    });
    const a = stack.open({ key: ["a"], payload: { n: 1 } });
    const b = stack.open({ key: ["b"], payload: { n: 2 } });
    // Only `a` is rendered; `b` is queued.
    expect(stack.getSnapshot()).toHaveLength(1);
    expect(stack.getSnapshot()[0]?.payload.n).toBe(1);
    expect(stack.getQueuedSnapshot()).toHaveLength(1);
    expect(stack.getQueuedSnapshot()[0]?.payload.n).toBe(2);
    expect(stack.getQueuedSnapshot()[0]?.phase).toBe("queued");

    await stack.dismiss(a, true);
    // `b` activates after `a` is removed.
    expect(stack.getSnapshot()).toHaveLength(1);
    expect(stack.getSnapshot()[0]?.payload.n).toBe(2);
    expect(stack.getSnapshot()[0]?.phase).toBe("active");
    expect(stack.getQueuedSnapshot()).toHaveLength(0);

    const bp = b.promise.promise;
    await stack.dismiss(b, false);
    expect(await bp).toBe(false);
  });

  it("open while the occupant leaves goes behind the waiting layer", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s", {
      scope: { strategy: "serial" },
    });
    const a = stack.open({ key: ["a"], payload: { n: 1 }, exitingDelay: 50 });
    const b = stack.open({ key: ["b"], payload: { n: 2 } });
    await stack.dismiss(a, true);
    const c = stack.open({ key: ["c"], payload: { n: 3 } });
    expect(stack.getSnapshot().map((l) => l.id)).toEqual([a.id]);
    expect(stack.getQueuedSnapshot().map((l) => l.id)).toEqual([b.id, c.id]);

    stack.settle(a);
    expect(stack.getSnapshot().map((l) => l.id)).toEqual([b.id]);
    await stack.dismiss(b, true);
    expect(stack.getSnapshot().map((l) => l.id)).toEqual([c.id]);
    expect(stack.getQueuedSnapshot()).toHaveLength(0);
  });

  it("open while the occupant leaves mounts at once when nobody waits", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s", {
      scope: { strategy: "serial" },
    });
    const a = stack.open({ key: ["a"], payload: { n: 1 }, exitingDelay: 50 });
    await stack.dismiss(a, true);
    const b = stack.open({ key: ["b"], payload: { n: 2 } });
    expect(stack.getSnapshot().map((l) => l.id)).toEqual([a.id, b.id]);
    expect(stack.getQueuedSnapshot()).toHaveLength(0);
    stack.settle(a);
  });

  it("a waiting layer mounts only when no layer is leaving any more", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s", {
      scope: { strategy: "serial" },
    });
    const open = (key: string, exitingDelay = 0) =>
      stack.open({ key: [key], payload: { n: 0 }, exitingDelay });
    const a = open("a", 50);
    await stack.dismiss(a, true);
    const b = open("b", 50);
    const c = open("c");
    await stack.dismiss(b, true);

    stack.settle(a);
    expect(stack.getSnapshot().map((l) => l.id)).toEqual([b.id]);
    expect(stack.getQueuedSnapshot().map((l) => l.id)).toEqual([c.id]);
    stack.settle(b);
    expect(stack.getSnapshot().map((l) => l.id)).toEqual([c.id]);
    expect(stack.getQueuedSnapshot()).toHaveLength(0);
  });

  it("upsert of a waiting key updates that entry; both callers get its answer", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s", {
      scope: { strategy: "serial" },
    });
    const a = stack.open({ key: ["a"], payload: { n: 0 } });
    const first = stack.open({ key: ["t"], payload: { n: 1 }, upsert: true });
    const second = stack.open({ key: ["t"], payload: { n: 2 }, upsert: true });
    expect(stack.getQueuedSnapshot()).toHaveLength(1);
    expect(stack.getQueuedSnapshot()[0]?.payload.n).toBe(2);
    expect(stack.getQueuedSnapshot()[0]?.phase).toBe("queued");

    await stack.dismiss(a, true);
    expect(stack.getSnapshot()).toHaveLength(1);
    expect(stack.getSnapshot()[0]?.payload.n).toBe(2);
    await stack.dismiss(stack.find(["t"])!, false);
    expect(await first.promise.promise).toBe(false);
    expect(await second.promise.promise).toBe(false);
  });

  it("upsert does not reuse a waiting entry that was already answered", async () => {
    const stack = new LayerStack<{ n: number }, number>("s", {
      scope: { strategy: "serial" },
    });
    stack.open({ key: ["a"], payload: { n: 0 } });
    const answered = stack.open({ key: ["t"], payload: { n: 1 } });
    await stack.dismiss(answered, 7);
    const next = stack.open({ key: ["t"], payload: { n: 2 }, upsert: true });
    expect(next).not.toBe(answered);
    expect(next.promise.settled).toBe(false);
  });

  it("upsert of a waiting key loads with the newest payload", async () => {
    const loaded: number[] = [];
    const stack = new LayerStack<{ n: number }, boolean>("s", {
      scope: { strategy: "serial" },
    });
    const loadFn = ({ payload }: { payload: { n: number } }) => {
      loaded.push(payload.n);
    };
    const a = stack.open({ key: ["a"], payload: { n: 0 } });
    stack.open({ key: ["t"], payload: { n: 1 }, upsert: true, loadFn });
    stack.open({ key: ["t"], payload: { n: 2 }, upsert: true, loadFn });
    await stack.dismiss(a, true);
    expect(loaded).toEqual([2]);
  });

  it("dismissAll resolves queued layers without mounting them", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s", {
      scope: { strategy: "serial" },
    });
    const a = stack.open({ key: ["a"], payload: { n: 1 } });
    const b = stack.open({ key: ["b"], payload: { n: 2 } });
    expect(stack.getQueuedSnapshot()).toHaveLength(1);
    await stack.dismissAll(true);
    expect(await a.promise.promise).toBe(true);
    expect(await b.promise.promise).toBe(true);
    expect(stack.getSnapshot()).toHaveLength(0);
    expect(stack.getQueuedSnapshot()).toHaveLength(0);
  });

  it("cancelAll rejects active and queued open() promises", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s", {
      scope: { strategy: "serial" },
    });
    const a = stack.open({ key: ["a"], payload: { n: 1 } });
    const b = stack.open({ key: ["b"], payload: { n: 2 } });
    expect(stack.getQueuedSnapshot()).toHaveLength(1);
    await stack.cancelAll({ reason: "cancelAll" });
    await expect(a.promise.promise).rejects.toBeInstanceOf(LayerCancelledError);
    await expect(b.promise.promise).rejects.toBeInstanceOf(LayerCancelledError);
    expect(stack.getSnapshot()).toHaveLength(0);
    expect(stack.getQueuedSnapshot()).toHaveLength(0);
    try {
      await a.promise.promise;
    } catch (error) {
      expect(isLayerCancelledError(error)).toBe(true);
      if (isLayerCancelledError(error)) {
        expect(error.reason).toBe("cancelAll");
      }
    }
  });

  it("cancelAll rejects every parallel active open()", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const a = stack.open({ key: ["a"], payload: { n: 1 } });
    const b = stack.open({ key: ["b"], payload: { n: 2 } });
    expect(stack.getSnapshot()).toHaveLength(2);
    await stack.cancelAll({ reason: "groupDispose" });
    await expect(a.promise.promise).rejects.toMatchObject({
      name: "LayerCancelledError",
      reason: "groupDispose",
    });
    await expect(b.promise.promise).rejects.toMatchObject({
      name: "LayerCancelledError",
      reason: "groupDispose",
    });
  });

  it("cancelAll propagates stackDisconnect reason", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const layer = stack.open({ key: ["a"], payload: { n: 1 } });
    await stack.cancelAll({ reason: "stackDisconnect" });
    try {
      await layer.promise.promise;
      expect.unreachable();
    } catch (error) {
      expect(isLayerCancelledError(error)).toBe(true);
      if (isLayerCancelledError(error)) {
        expect(error.reason).toBe("stackDisconnect");
      }
    }
  });

  it("cancelAll does not raise unhandledrejection for void open()", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown) => {
      unhandled.push(reason);
    };
    process.on("unhandledRejection", onUnhandled);
    try {
      void stack.open({ key: ["a"], payload: { n: 1 } }).promise.promise;
      await stack.cancelAll();
      await Promise.resolve();
      await Promise.resolve();
      expect(unhandled).toHaveLength(0);
    } finally {
      process.off("unhandledRejection", onUnhandled);
    }
  });

  it("cancelAll skips blockers", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const layer = stack.open({ key: ["a"], payload: { n: 1 } });
    stack.addBlocker(() => false);
    await stack.cancelAll();
    await expect(layer.promise.promise).rejects.toBeInstanceOf(
      LayerCancelledError,
    );
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("cancelAll rejects every open() even if onLayerDismiss throws", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    stack.onLayerDismiss = () => {
      throw new Error("hook boom");
    };
    const a = stack.open({ key: ["a"], payload: { n: 1 } });
    const b = stack.open({ key: ["b"], payload: { n: 2 } });
    await expect(stack.cancelAll()).rejects.toThrow("hook boom");
    await expect(a.promise.promise).rejects.toBeInstanceOf(LayerCancelledError);
    await expect(b.promise.promise).rejects.toBeInstanceOf(LayerCancelledError);
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("dismissAll(undefined) for void R still resolves (not cancel)", async () => {
    const stack = new LayerStack<{ n: number }, void>("s");
    const layer = stack.open({ key: ["a"], payload: { n: 1 } });
    await stack.dismissAll(undefined);
    await expect(layer.promise.promise).resolves.toBe(undefined);
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("dismissAll() omits response for void R", async () => {
    const stack = new LayerStack<{ n: number }, void>("s");
    const layer = stack.open({ key: ["a"], payload: { n: 1 } });
    await stack.dismissAll();
    await expect(layer.promise.promise).resolves.toBe(undefined);
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("onLoadError block (default): error occupies lane; queued waits; no leapfrog", async () => {
    let rejectLoad!: (error: Error) => void;
    const stack = new LayerStack<{ n: number }, boolean, Error>("s", {
      scope: { strategy: "serial" },
    });
    const a = stack.open({
      key: ["a"],
      payload: { n: 1 },
      loadFn: () =>
        new Promise<never>((_, reject) => {
          rejectLoad = reject;
        }),
    });
    stack.open({ key: ["b"], payload: { n: 2 } });
    expect(stack.getQueuedSnapshot()).toHaveLength(1);

    rejectLoad(new Error("boom"));
    await expect(a.promise.promise).rejects.toThrow("boom");
    expect(stack.getSnapshot()).toEqual([
      expect.objectContaining({ phase: "error", payload: { n: 1 } }),
    ]);
    expect(stack.getQueuedSnapshot()).toEqual([
      expect.objectContaining({ phase: "queued", payload: { n: 2 } }),
    ]);

    const c = stack.open({ key: ["c"], payload: { n: 3 } });
    expect(stack.getSnapshot()).toHaveLength(1);
    expect(stack.getQueuedSnapshot().map((l) => l.payload.n)).toEqual([2, 3]);
    expect(c.state.phase).toBe("queued");

    await stack.dismiss(a, false);
    expect(stack.getSnapshot()).toEqual([
      expect.objectContaining({ phase: "active", payload: { n: 2 } }),
    ]);
    expect(stack.getQueuedSnapshot()).toEqual([
      expect.objectContaining({ payload: { n: 3 } }),
    ]);
  });

  it("onLoadError advance: reject removes layer and drains queue", async () => {
    let rejectLoad!: (error: Error) => void;
    const stack = new LayerStack<{ n: number }, boolean, Error>("s", {
      scope: { strategy: "serial", onLoadError: "advance" },
    });
    const a = stack.open({
      key: ["a"],
      payload: { n: 1 },
      loadFn: () =>
        new Promise<never>((_, reject) => {
          rejectLoad = reject;
        }),
    });
    stack.open({ key: ["b"], payload: { n: 2 } });
    expect(stack.getQueuedSnapshot()).toHaveLength(1);

    rejectLoad(new Error("boom"));
    await expect(a.promise.promise).rejects.toThrow("boom");
    expect(stack.getSnapshot()).toEqual([
      expect.objectContaining({ phase: "active", payload: { n: 2 } }),
    ]);
    expect(stack.getQueuedSnapshot()).toHaveLength(0);

    const c = stack.open({ key: ["c"], payload: { n: 3 } });
    expect(c.state.phase).toBe("queued");
    expect(stack.getQueuedSnapshot().map((l) => l.payload.n)).toEqual([3]);
  });

  it("onLoadError advance: empty queue clears the failed layer", async () => {
    const stack = new LayerStack<{ n: number }, boolean, Error>("s", {
      scope: { strategy: "serial", onLoadError: "advance" },
    });
    const a = stack.open({
      key: ["a"],
      payload: { n: 1 },
      loadFn: async () => {
        throw new Error("boom");
      },
    });
    await expect(a.promise.promise).rejects.toThrow("boom");
    expect(stack.getSnapshot()).toHaveLength(0);
    expect(stack.getQueuedSnapshot()).toHaveLength(0);
  });

  it("onLoadError advance: fires onLayerDismiss before remove", async () => {
    const dismissed: string[] = [];
    let phaseAtHook: string | undefined;
    const stack = new LayerStack<{ n: number }, boolean, Error>("s", {
      scope: { strategy: "serial", onLoadError: "advance" },
    });
    stack.onLayerDismiss = (layer) => {
      dismissed.push(layer.id);
      phaseAtHook = layer.state.phase;
    };
    const a = stack.open({
      key: ["a"],
      payload: { n: 1 },
      loadFn: async () => {
        throw new Error("boom");
      },
    });
    await expect(a.promise.promise).rejects.toThrow("boom");
    expect(dismissed).toEqual([a.id]);
    expect(phaseAtHook).toBe("dismissed");
  });

  it("onLoadError advance: dismiss on failed handle is a no-op for the next layer", async () => {
    let rejectLoad!: (error: Error) => void;
    const stack = new LayerStack<{ n: number }, boolean, Error>("s", {
      scope: { strategy: "serial", onLoadError: "advance" },
    });
    const a = stack.open({
      key: ["a"],
      payload: { n: 1 },
      loadFn: () =>
        new Promise<never>((_, reject) => {
          rejectLoad = reject;
        }),
    });
    const b = stack.open({ key: ["b"], payload: { n: 2 } });
    rejectLoad(new Error("boom"));
    await expect(a.promise.promise).rejects.toThrow("boom");
    expect(stack.getSnapshot()[0]?.id).toBe(b.id);

    await expect(stack.dismiss(a, false)).resolves.toBe(true);
    expect(stack.getSnapshot()).toEqual([
      expect.objectContaining({ id: b.id, phase: "active" }),
    ]);
    await expect(a.promise.promise).rejects.toThrow("boom");
  });

  it("onLoadError advance is ignored on parallel stacks", async () => {
    const stack = new LayerStack<{ n: number }, boolean, Error>("s", {
      scope: { strategy: "parallel", onLoadError: "advance" },
    });
    const a = stack.open({
      key: ["a"],
      payload: { n: 1 },
      loadFn: async () => {
        throw new Error("boom");
      },
    });
    await expect(a.promise.promise).rejects.toThrow("boom");
    expect(stack.getSnapshot()).toEqual([
      expect.objectContaining({ phase: "error", payload: { n: 1 } }),
    ]);
  });

  it("cancelQueued resolves a queued layer without mounting it", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s", {
      scope: { strategy: "serial" },
    });
    const a = stack.open({ key: ["a"], payload: { n: 1 } });
    const b = stack.open({ key: ["b"], payload: { n: 2 } });
    expect(stack.getQueuedSnapshot()[0]?.phase).toBe("queued");
    const bp = b.promise.promise;
    expect(stack.cancelQueued(["b"], false)).toBe(true);
    expect(await bp).toBe(false);
    expect(stack.getSnapshot()).toHaveLength(1);
    expect(stack.getSnapshot()[0]?.payload.n).toBe(1);
    expect(stack.getQueuedSnapshot()).toHaveLength(0);

    await stack.dismiss(a, true);
    expect(stack.getSnapshot()).toHaveLength(0);
    void a;
  });

  it("cancelQueued returns false for a key not in the queue", () => {
    const stack = new LayerStack<{ n: number }, boolean>("s", {
      scope: { strategy: "serial" },
    });
    stack.open({ key: ["a"], payload: { n: 1 } });
    expect(stack.cancelQueued(["missing"], false)).toBe(false);
  });

  it("cancelQueued by id removes exact queued instance", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s", {
      scope: { strategy: "serial" },
    });
    const a = stack.open({ key: ["a"], payload: { n: 1 } });
    const b = stack.open({ key: ["k"], payload: { n: 2 } });
    const c = stack.open({ key: ["k"], payload: { n: 3 } });
    const cp = c.promise.promise;
    expect(stack.cancelQueued(["k"], false, { id: c.id })).toBe(true);
    expect(await cp).toBe(false);
    expect(stack.getQueuedSnapshot()).toHaveLength(1);
    expect(stack.getQueuedSnapshot()[0]?.id).toBe(b.id);
    expect(stack.getSnapshot()[0]?.id).toBe(a.id);
    await stack.dismiss(a, true);
    void b;
  });

  it("cancelQueued by id returns false for unknown id", () => {
    const stack = new LayerStack<{ n: number }, boolean>("s", {
      scope: { strategy: "serial" },
    });
    stack.open({ key: ["a"], payload: { n: 1 } });
    stack.open({ key: ["k"], payload: { n: 2 } });
    expect(stack.cancelQueued(["k"], false, { id: "missing" })).toBe(false);
  });

  it("cancelQueued without id cancels FIFO head", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s", {
      scope: { strategy: "serial" },
    });
    stack.open({ key: ["a"], payload: { n: 1 } });
    const b = stack.open({ key: ["k"], payload: { n: 2 } });
    const c = stack.open({ key: ["k"], payload: { n: 3 } });
    const bp = b.promise.promise;
    expect(stack.cancelQueued(["k"], false)).toBe(true);
    expect(await bp).toBe(false);
    expect(stack.getQueuedSnapshot()).toHaveLength(1);
    expect(stack.getQueuedSnapshot()[0]?.id).toBe(c.id);
  });

  it("cancelQueued by id returns false for mounted layer", () => {
    const stack = new LayerStack<{ n: number }, boolean>("s", {
      scope: { strategy: "serial" },
    });
    const a = stack.open({ key: ["a"], payload: { n: 1 } });
    expect(stack.cancelQueued(["a"], false, { id: a.id })).toBe(false);
  });

  it("cancelQueued by id returns false when id is queued under a different key", () => {
    const stack = new LayerStack<{ n: number }, boolean>("s", {
      scope: { strategy: "serial" },
    });
    stack.open({ key: ["a"], payload: { n: 1 } });
    const b = stack.open({ key: ["b"], payload: { n: 2 } });
    expect(stack.cancelQueued(["k"], false, { id: b.id })).toBe(false);
    expect(stack.getQueuedSnapshot()[0]?.id).toBe(b.id);
  });

  it("cancelQueued by id removes middle of three same-key queued", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s", {
      scope: { strategy: "serial" },
    });
    stack.open({ key: ["a"], payload: { n: 1 } });
    const b = stack.open({ key: ["k"], payload: { n: 2 } });
    const c = stack.open({ key: ["k"], payload: { n: 3 } });
    const d = stack.open({ key: ["k"], payload: { n: 4 } });
    const cp = c.promise.promise;
    expect(stack.cancelQueued(["k"], false, { id: c.id })).toBe(true);
    expect(await cp).toBe(false);
    expect(stack.getQueuedSnapshot().map((l) => l.id)).toEqual([b.id, d.id]);
  });

  it("cancelQueued with empty opts cancels FIFO head", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s", {
      scope: { strategy: "serial" },
    });
    stack.open({ key: ["a"], payload: { n: 1 } });
    const b = stack.open({ key: ["k"], payload: { n: 2 } });
    const c = stack.open({ key: ["k"], payload: { n: 3 } });
    const bp = b.promise.promise;
    expect(stack.cancelQueued(["k"], false, {})).toBe(true);
    expect(await bp).toBe(false);
    expect(stack.getQueuedSnapshot()[0]?.id).toBe(c.id);
  });
});

describe("LayerStack — dismiss while waiting", () => {
  function serial() {
    const stack = new LayerStack<{ n: number }, number | undefined>("s", {
      scope: { strategy: "serial" },
    });
    const open = (key: string, extra: { exitingDelay?: number } = {}) =>
      stack.open({ key: [key], payload: { n: 0 }, ...extra });
    const waiting = () => stack.getQueuedSnapshot().map((l) => l.id);
    const mounted = () => stack.getSnapshot().map((l) => l.id);
    return { stack, open, waiting, mounted };
  }

  it("resolves with the response, leaves the queue at once and never mounts", async () => {
    const { stack, open, waiting, mounted } = serial();
    const a = open("a");
    const b = open("b", { exitingDelay: 50 });
    const c = open("c");
    expect(await stack.dismiss(b, 7)).toBe(true);
    expect(await b.promise.promise).toBe(7);
    expect(b.state.phase).toBe("dismissed");
    expect(b.state.transition).toBe("settled");
    expect(mounted()).toEqual([a.id]);
    expect(waiting()).toEqual([c.id]);

    await stack.dismiss(c);
    expect(await c.promise.promise).toBeUndefined();
    expect(waiting()).toEqual([]);
    await stack.dismiss(a, 1);
    expect(mounted()).toEqual([]);
  });

  it("blockers can veto it; force skips them", async () => {
    const { stack, open, waiting } = serial();
    open("a");
    const b = open("b");
    const c = open("c");
    const stop = stack.addBlocker((l) => l.id !== b.id);
    c.addBlocker(() => false);
    expect(await stack.dismiss(b, 1)).toBe(false);
    expect(await stack.dismiss(c, 1)).toBe(false);
    expect(waiting()).toEqual([b.id, c.id]);
    expect(stack.getQueuedSnapshot()[0]?.dismissing).toBe(false);

    expect(await stack.dismiss(c, 2, { force: true })).toBe(true);
    expect(waiting()).toEqual([b.id]);
    stop();
    expect(await stack.dismiss(b, 3)).toBe(true);
    expect(waiting()).toEqual([]);
  });

  it("dismissed in the same tick as the occupant, it never mounts or loads", async () => {
    const { stack, open, mounted, waiting } = serial();
    const loaded: string[] = [];
    const a = open("a");
    const b = stack.open({
      key: ["b"],
      payload: { n: 0 },
      loadFn: () => loaded.push("b"),
    });
    const c = open("c");
    const first = stack.dismiss(a, 1);
    const second = stack.dismiss(b, 2);
    expect(b.state.phase).toBe("dismissed");
    expect(await first).toBe(true);
    expect(await second).toBe(true);
    expect(loaded).toEqual([]);
    expect(mounted()).toEqual([c.id]);
    expect(waiting()).toEqual([]);
  });

  it("does not mount while its blockers decide; the queue behind it waits too", async () => {
    const { stack, open, waiting, mounted } = serial();
    const a = open("a");
    const b = open("b");
    const c = open("c");
    const gate = deferred<boolean>();
    b.addBlocker(() => gate.promise);
    const dismissed = stack.dismiss(b, 1);
    await stack.dismiss(a, 1);
    const d = open("d");
    expect(mounted()).toEqual([]);
    expect(waiting()).toEqual([b.id, c.id, d.id]);

    gate.resolve(true);
    expect(await dismissed).toBe(true);
    expect(mounted()).toEqual([c.id]);
    expect(waiting()).toEqual([d.id]);
  });

  it("a late veto mounts it at once when its turn has come, else at its turn", async () => {
    const { stack, open, waiting, mounted } = serial();
    const a = open("a");
    const b = open("b");
    const c = open("c");
    const gates = [deferred<boolean>(), deferred<boolean>()] as const;
    b.addBlocker(() => gates[0].promise);
    c.addBlocker(() => gates[1].promise);
    const answers = [stack.dismiss(b, 1), stack.dismiss(c, 1)];
    await stack.dismiss(a, 1);
    gates[1].resolve(false);
    expect(await answers[1]).toBe(false);
    expect(mounted()).toEqual([]);
    expect(waiting()).toEqual([b.id, c.id]);

    gates[0].resolve(false);
    expect(await answers[0]).toBe(false);
    expect(mounted()).toEqual([b.id]);
    expect(waiting()).toEqual([c.id]);
    await stack.dismiss(b, 1, { force: true });
    expect(mounted()).toEqual([c.id]);
  });

  it("force and cancelQueued end the wait for a blocker that never answers", async () => {
    for (const end of ["force", "cancelQueued"]) {
      const { stack, open, waiting, mounted } = serial();
      const a = open("a");
      const b = open("b", { exitingDelay: 50 });
      const c = open("c");
      b.addBlocker(() => new Promise<boolean>(() => {}));
      void stack.dismiss(b, 1);
      await stack.dismiss(a, 1);
      expect(mounted()).toEqual([]);
      if (end === "force") void stack.dismiss(b, 2, { force: true });
      else stack.cancelQueued(["b"], 2);
      expect(mounted()).toEqual([c.id]);
      expect(waiting()).toEqual([]);
      expect(await b.promise.promise).toBe(2);
    }
  });

  it("dismissAll and cancelAll end it too, and the stack opens again", async () => {
    for (const end of ["dismissAll", "cancelAll"]) {
      const { stack, open, waiting, mounted } = serial();
      const a = open("a");
      const b = open("b");
      const c = open("c");
      b.addBlocker(() => new Promise<boolean>(() => {}));
      void stack.dismiss(b, 1);
      await stack.dismiss(a, 1);
      if (end === "dismissAll") await stack.dismissAll(2);
      else await stack.cancelAll();
      expect(waiting()).toEqual([]);
      for (const layer of [b, c]) {
        const answer = await layer.promise.promise.catch((e: unknown) => e);
        if (end === "dismissAll") expect(answer).toBe(2);
        else expect(isLayerCancelledError(answer)).toBe(true);
      }
      const d = open("d");
      expect(mounted()).toEqual([d.id]);
    }
  });

  it("the first answer wins when the queue is cleared while a blocker thinks", async () => {
    const { stack, open } = serial();
    open("a");
    const b = open("b");
    const c = open("c");
    const gate = deferred<boolean>();
    stack.addBlocker(() => gate.promise);
    const first = stack.dismiss(b, 1);
    const second = stack.dismiss(c, 1);
    expect(stack.cancelQueued(["b"], 2)).toBe(true);
    await stack.cancelAll();
    gate.resolve(true);
    expect(await first).toBe(true);
    expect(await second).toBe(true);
    expect(await b.promise.promise).toBe(2);
    await expect(c.promise.promise).rejects.toBeInstanceOf(LayerCancelledError);
  });

  it("upsert skips a layer that nothing can keep any more", async () => {
    const { stack, open } = serial();
    const a = open("a");
    const b = open("b");
    const dismissed = [stack.dismiss(a, 1), stack.dismiss(b, 1)];
    for (const old of [a, b]) {
      const next = stack.open({
        key: old.key,
        payload: { n: 2 },
        upsert: true,
      });
      expect(next).not.toBe(old);
      expect(old.state.payload.n).toBe(0);
      expect(next.promise.settled).toBe(false);
    }
    await Promise.all(dismissed);
  });

  it("cancelQueued with an id that is undefined names nobody", () => {
    const { stack, open, waiting } = serial();
    open("a");
    const b = open("b");
    expect(stack.cancelQueued(["b"], 1, { id: undefined })).toBe(false);
    expect(waiting()).toEqual([b.id]);
    expect(stack.cancelQueued(["b"], 1, {})).toBe(true);
  });

  it("upsert afterwards opens a new layer", async () => {
    const { stack, open, waiting } = serial();
    open("a");
    const b = open("b");
    await stack.dismiss(b, 1);
    const next = stack.open({ key: ["b"], payload: { n: 2 }, upsert: true });
    expect(next).not.toBe(b);
    expect(waiting()).toEqual([next.id]);
    expect(next.promise.settled).toBe(false);
  });
});

describe("LayerStack — upsert while blockers decide", () => {
  function setup(where: "serial" | "parallel" | "waiting") {
    const stack = new LayerStack<{ pct: number }, string>("s", {
      scope: { strategy: where === "parallel" ? "parallel" : "serial" },
    });
    if (where === "waiting") stack.open({ key: ["a"], payload: { pct: 0 } });
    const progress = (pct: number) =>
      stack.open({ key: ["upload"], payload: { pct }, upsert: true });
    const shown = () =>
      [...stack.getSnapshot(), ...stack.getQueuedSnapshot()]
        .filter((l) => l.key[0] === "upload")
        .map((l) => l.payload.pct);
    return { stack, progress, shown };
  }

  it("a veto leaves one layer with the newest payload", async () => {
    for (const where of ["serial", "parallel", "waiting"] as const) {
      const { stack, progress, shown } = setup(where);
      const first = progress(10);
      const gate = deferred<boolean>();
      const stop = stack.addBlocker(() => gate.promise);
      const cancelled = stack.dismiss(first, "cancel");
      stop();
      expect(progress(50)).toBe(first);
      expect(shown()).toEqual([50]);
      gate.resolve(false);
      expect(await cancelled).toBe(false);
      expect(progress(90)).toBe(first);
      expect(shown()).toEqual([90]);
    }
  });

  it("a blocker added while the dismissal starts can still keep the layer for upsert", async () => {
    const { stack, progress, shown } = setup("parallel");
    const first = progress(10);
    const stop = stack.subscribe(() => {
      stop();
      first.addBlocker(() => false);
    });
    expect(await stack.dismiss(first, "cancel")).toBe(false);
    expect(progress(90)).toBe(first);
    expect(shown()).toEqual([90]);
  });

  it("if they allow it, both callers get the same answer; the next upsert opens anew", async () => {
    for (const where of ["serial", "parallel", "waiting"] as const) {
      const { stack, progress, shown } = setup(where);
      const first = progress(10);
      const gate = deferred<boolean>();
      first.addBlocker(() => gate.promise);
      const cancelled = stack.dismiss(first, "cancel");
      const second = progress(50);
      gate.resolve(true);
      expect(await cancelled).toBe(true);
      expect(await first.promise.promise).toBe("cancel");
      expect(await second.promise.promise).toBe("cancel");
      expect(shown()).toEqual([]);
      expect(progress(90)).not.toBe(first);
      expect(shown()).toEqual([90]);
    }
  });
});

describe("LayerStack — upsert after a failed load", () => {
  const tick = () => new Promise<void>((r) => setTimeout(r, 0));

  /** Each load waits for the test to answer it, in order. */
  function setup(scope?: StackOptions["scope"]) {
    const stack = new LayerStack<{ n: number }, string, Error, string>("s", {
      scope,
    });
    const loads: Array<{
      payload: { n: number };
      signal: AbortSignal;
      resolve: (data: string) => void;
      reject: (error: Error) => void;
    }> = [];
    const upsert = (n: number, load = true) => {
      const layer = stack.open({
        key: ["k"],
        payload: { n },
        upsert: true,
        loadFn: load
          ? (ctx) =>
              new Promise<string>((resolve, reject) => {
                loads.push({ ...ctx, resolve, reject });
              })
          : undefined,
      });
      const answer = layer.promise.promise.then(
        (value) => ({ value }),
        (error: Error) => ({ error: error.message }),
      );
      return { layer, answer };
    };
    const fail = async (message: string) => {
      loads.at(-1)!.reject(new Error(message));
      await tick();
    };
    const shown = () =>
      stack
        .getSnapshot()
        .map((l) => [l.phase, l.payload.n, l.data, l.error?.message]);
    return { stack, loads, upsert, fail, shown };
  }

  it("loads again in the same layer; the new promise gets the new answer", async () => {
    for (const scope of [
      undefined,
      { strategy: "serial", onLoadError: "block" },
    ] as const) {
      const { stack, loads, upsert, fail, shown } = setup(scope);
      const first = upsert(1);
      const waiting = scope && stack.open({ key: ["b"], payload: { n: 0 } });
      await fail("gone");
      expect(await first.answer).toEqual({ error: "gone" });
      expect(shown()[0]).toEqual(["error", 1, undefined, "gone"]);

      const second = upsert(2);
      expect(second.layer).toBe(first.layer);
      expect(shown()).toEqual([["pending", 2, undefined, undefined]]);
      expect(loads.map((l) => l.payload.n)).toEqual([1, 2]);
      expect(loads[1]?.signal.aborted).toBe(false);

      loads[1]!.resolve("data");
      await tick();
      expect(shown()).toEqual([["active", 2, "data", undefined]]);
      await stack.dismiss(second.layer, "ok");
      expect(await second.answer).toEqual({ value: "ok" });
      if (waiting) expect(waiting.state.phase).toBe("active");
    }
  });

  it("a second failure rejects that caller and can be tried once more", async () => {
    const { stack, loads, upsert, fail, shown } = setup();
    upsert(1);
    await fail("one");
    const second = upsert(2);
    await fail("two");
    expect(await second.answer).toEqual({ error: "two" });
    expect(shown()).toEqual([["error", 2, undefined, "two"]]);

    const third = upsert(3);
    loads[2]!.resolve("data");
    await tick();
    expect(shown()).toEqual([["active", 3, "data", undefined]]);
    await stack.dismiss(third.layer, "ok");
    expect(await third.answer).toEqual({ value: "ok" });
  });

  it("while a load runs, the first or a later one, upsert starts no other", async () => {
    const { loads, upsert, fail, shown } = setup();
    const first = upsert(1);
    const second = upsert(2);
    expect(loads).toHaveLength(1);
    expect(second.layer.promise).toBe(first.layer.promise);
    await fail("gone");
    expect(await second.answer).toEqual({ error: "gone" });

    const third = upsert(3);
    const { promise } = third.layer;
    expect(upsert(4).layer.promise).toBe(promise);
    expect(loads).toHaveLength(2);
    expect(shown()).toEqual([["pending", 4, undefined, undefined]]);
  });

  it("onLoadError advance: the failed layer is gone, so a new one loads at its turn", async () => {
    const { stack, loads, upsert, fail, shown } = setup({
      strategy: "serial",
      onLoadError: "advance",
    });
    const first = upsert(1);
    const b = stack.open({ key: ["b"], payload: { n: 0 } });
    await fail("gone");
    expect(await first.answer).toEqual({ error: "gone" });
    const second = upsert(2);
    expect(second.layer).not.toBe(first.layer);
    expect(stack.getQueuedSnapshot().map((l) => l.payload.n)).toEqual([2]);
    await stack.dismiss(b, "b");
    expect(shown()).toEqual([["pending", 2, undefined, undefined]]);
    loads[1]!.resolve("data");
    await tick();
    expect(shown()).toEqual([["active", 2, "data", undefined]]);
  });

  it("dismissed while it loads again: the new caller gets that answer, the load is aborted", async () => {
    const { stack, loads, upsert, fail } = setup();
    const { layer } = upsert(1);
    await fail("gone");
    const gate = deferred<boolean>();
    layer.addBlocker(() => gate.promise);
    const dismissed = stack.dismiss(layer, "closed");
    const second = upsert(2);
    expect(second.layer).toBe(layer);
    gate.resolve(true);
    expect(await dismissed).toBe(true);
    expect(await second.answer).toEqual({ value: "closed" });
    expect(loads[1]?.signal.aborted).toBe(true);
    loads[1]!.resolve("late");
    await tick();
    expect(layer.state.phase).toBe("dismissed");
  });

  it("a load that throws at once, retried by a subscriber: each caller keeps its own answer", async () => {
    const client = new LayerClient();
    const stack = client.getStack("s");
    const loadFn = (): string => {
      if (++loads === 1) throw new Error("gone");
      return "data";
    };
    let loads = 0;
    const upsert = () =>
      client.open<number, string>({
        stack: "s",
        key: ["k"],
        payload: 0,
        upsert: true,
        loadFn,
      });
    let second: Promise<string> | undefined;
    stack.subscribe(() => {
      if (stack.getSnapshot()[0]?.phase === "error") second ??= upsert();
    });
    await expect(upsert()).rejects.toThrow("gone");
    await tick();
    expect(stack.getSnapshot()[0]?.phase).toBe("active");
    await stack.dismiss(stack.find(["k"])!, "ok" as never);
    expect(await second).toBe("ok");
  });

  it("an upsert from an abort listener of the leaving layer opens a new one", async () => {
    const stack = new LayerStack<number, string>("s");
    const upsert = () =>
      stack.open({
        key: ["k"],
        payload: 0,
        upsert: true,
        loadFn: ({ signal }) => {
          signal.addEventListener("abort", () => (next ??= upsert()));
          return Promise.reject(new Error("gone"));
        },
      });
    let next: ReturnType<typeof upsert> | undefined;
    const first = upsert();
    await expect(first.promise.promise).rejects.toThrow("gone");
    await stack.dismiss(first, "x", { force: true });
    expect(next).toBeDefined();
    expect(next).not.toBe(first);
    await expect(next!.promise.promise).rejects.toThrow("gone");
    expect(stack.getSnapshot().map((l) => l.id)).toEqual([next!.id]);
  });

  it("an upsert without a loadFn shows the layer, as open does", async () => {
    const { stack, upsert, fail, shown } = setup();
    upsert(1);
    await fail("gone");
    const second = upsert(2, false);
    expect(shown()).toEqual([["active", 2, undefined, undefined]]);
    await stack.dismiss(second.layer, "ok");
    expect(await second.answer).toEqual({ value: "ok" });
  });
});

describe("LayerStack — owner and release", () => {
  const tick = () => new Promise<void>((r) => setTimeout(r, 0));
  function setup(strategy: "serial" | "parallel" = "parallel") {
    const stack = new LayerStack<number, string | undefined>("s", {
      scope: { strategy },
    });
    const gate = deferred<boolean>();
    const asked = mock(() => gate.promise);
    const open = (owner: object | undefined, payload = 0, upsert = false) =>
      stack.open({ key: ["k"], payload, owner, upsert });
    return { stack, gate, asked, open };
  }

  it("only who shows it can let go; without blockers the layer leaves at once", async () => {
    const { stack, open } = setup("serial");
    const [a, b] = [{}, {}];
    const mounted = open(a);
    const waiting = open(b);
    stack.release(waiting, a);
    stack.release(mounted, b);
    await tick();
    expect(stack.getSnapshot()).toHaveLength(1);
    stack.release(waiting, b);
    expect(stack.getQueuedSnapshot()).toHaveLength(0);
    stack.release(mounted, a);
    expect(open(a)).not.toBe(mounted);
    expect(await mounted.promise.promise).toBeUndefined();
  });

  it("opened again by an owner in the same tick: it stays and nobody is asked", async () => {
    for (const upsert of [true, false]) {
      const { stack, asked, open } = setup();
      const [a, b] = [{}, {}];
      const layer = open(a, 1);
      layer.addBlocker(asked);
      stack.release(layer, a);
      expect(layer.state.dismissing).toBe(true);
      const next = upsert ? b : a;
      expect(open(next, 2, upsert)).toBe(layer);
      expect(stack.owns(layer, next)).toBe(true);
      expect(stack.owns(layer, upsert ? a : b)).toBe(false);
      expect(layer.state).toMatchObject({ dismissing: false, payload: 2 });
      await tick();
      expect(asked).not.toHaveBeenCalled();
      expect(layer.state.phase).toBe("active");
    }
  });

  it("opened again while a blocker decides: the answer changes nothing", async () => {
    const { stack, gate, asked, open } = setup();
    const a = {};
    const layer = open(a);
    layer.addBlocker(asked);
    const second = mock(() => true);
    layer.addBlocker(second);
    stack.release(layer, a);
    await tick();
    expect(asked).toHaveBeenCalledTimes(1);
    expect(open(a, 0, true)).toBe(layer);
    await tick();
    const { state } = layer;
    gate.resolve(true);
    await tick();
    expect(layer.state).toBe(state);
    expect(second).not.toHaveBeenCalled();
  });

  it("released, opened and released again in one tick: it leaves", async () => {
    const { stack, open } = setup();
    const a = {};
    const layer = open(a);
    layer.addBlocker(() => true);
    stack.release(layer, a);
    open(a, 0, true);
    stack.release(layer, a);
    await tick();
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("released and closed by force in one tick: no blocker is asked", async () => {
    const { stack, asked, open } = setup();
    const a = {};
    const layer = open(a);
    layer.addBlocker(asked);
    stack.release(layer, a);
    void stack.dismiss(layer, "yes", { force: true });
    await tick();
    expect(asked).not.toHaveBeenCalled();
    expect(await layer.promise.promise).toBe("yes");
  });

  it("the withdrawn question does not disturb the next one", async () => {
    const { stack, gate, asked, open } = setup();
    const a = {};
    const layer = open(a);
    layer.addBlocker(asked);
    stack.release(layer, a);
    open(a);
    stack.release(layer, a);
    await tick();
    expect(layer.state.dismissing).toBe(true);
    const dismissed = stack.dismiss(layer, "yes");
    await tick();
    expect(asked).toHaveBeenCalledTimes(1);
    gate.resolve(true);
    expect(await dismissed).toBe(true);
  });

  it("without upsert, an open reuses only what this owner released, with this key", async () => {
    const { stack, gate, asked, open } = setup();
    const a = {};
    const openAs = (owner: object, key: string) =>
      stack.open({ key: [key], payload: 0, owner, exitingDelay: 10_000 });
    const layer = openAs(a, "k");
    layer.addBlocker(asked);
    expect(openAs(a, "k")).not.toBe(layer);
    stack.release(layer, a);
    expect(open({})).not.toBe(layer);
    expect(openAs(a, "other")).not.toBe(layer);
    gate.resolve(true);
    await tick();
    expect(layer.state.transition).toBe("exiting");
    expect(openAs(a, "k")).not.toBe(layer);
    await stack.cancelAll();
  });

  it("a waiting layer keeps its place meanwhile, and mounts when it is opened again", async () => {
    const { stack, gate, asked, open } = setup("serial");
    const a = {};
    const first = stack.open({ key: ["first"], payload: 0 });
    const layer = open(a);
    const last = stack.open({ key: ["last"], payload: 0 });
    layer.addBlocker(asked);
    stack.release(layer, a);
    await stack.dismiss(first, undefined);
    expect(stack.getSnapshot()).toHaveLength(0);
    open(a);
    expect(stack.getSnapshot().map((l) => l.id)).toEqual([layer.id]);
    expect(last.state.phase).toBe("queued");
    gate.resolve(true);
  });

  it("a dismissal by anybody else is not taken back", async () => {
    for (const order of ["dismiss first", "release first", "after a veto"]) {
      const { stack, gate, asked, open } = setup();
      const a = {};
      const layer = open(a);
      if (order === "after a veto") {
        const stop = layer.addBlocker(() => false);
        stack.release(layer, a);
        await tick();
        stop();
        expect(layer.state.dismissing).toBe(false);
      }
      layer.addBlocker(asked);
      if (order === "release first") stack.release(layer, a);
      const dismissed = stack.dismiss(layer, "yes");
      if (order === "dismiss first") stack.release(layer, a);
      expect(open(a, 0, true)).toBe(layer);
      expect(layer.state.dismissing).toBe(true);
      gate.resolve(true);
      expect(await dismissed).toBe(true);
      expect(layer.state.phase).toBe("dismissed");
    }
  });

  it("the layer stays until the last owner lets go, in any order and either way", async () => {
    for (const first of [0, 1] as const)
      for (const opts of [undefined, { final: true }]) {
        const { stack, open } = setup("serial");
        const owners = [{}, {}] as const;
        const last = owners[1 - first]!;
        const blocker = mock(() => true);
        const layer = open(owners[0], 0, true);
        open(owners[1], 0, true);
        const next = stack.open({ key: ["next"], payload: 0 });
        layer.addBlocker(blocker);
        stack.release(layer, owners[first], opts);
        await tick();
        expect(blocker).not.toHaveBeenCalled();
        expect(stack.owns(layer, owners[first])).toBe(false);
        expect(stack.owns(layer, last)).toBe(true);
        stack.release(layer, last, opts);
        await tick();
        expect(blocker).toHaveBeenCalledTimes(1);
        expect(stack.owns(layer, last)).toBe(true);
        expect(next.state.phase).toBe("active");
      }
  });

  it("shows the content of the one that opened it last and still shows it", async () => {
    const { stack, open } = setup();
    const [a, b, c] = [{}, {}, {}];
    const layer = open(a, 1, true);
    open(b, 2, true);
    open(c, 3, true);
    stack.release(layer, b);
    expect(stack.getSnapshot()[0]?.payload).toBe(3);
    stack.release(layer, c, { final: true });
    expect(stack.getSnapshot()[0]?.payload).toBe(1);
    open(b, 4, true);
    open(a, 5, true);
    stack.release(layer, a);
    expect(stack.getSnapshot()[0]?.payload).toBe(4);
    stack.release(layer, b);
    await tick();
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("a change by anybody else stays, whoever lets go afterwards", () => {
    const upload = () => {
      const stack = new LayerStack<{ by: string; pct: number }, void>("s");
      const owners = { a: {}, b: {}, c: {} };
      const show = (by: keyof typeof owners, pct: number) =>
        stack.open({
          key: ["k"],
          payload: { by, pct },
          owner: owners[by],
          upsert: true,
        });
      const layer = show("a", 40);
      const leave = (by: keyof typeof owners) => {
        stack.release(layer, owners[by]);
        return layer.state.payload;
      };
      const change = {
        update: () => stack.update(layer, { pct: 90 }),
        upsert: () =>
          void stack.open({
            key: ["k"],
            payload: { by: "handle", pct: 90 },
            upsert: true,
          }),
      };
      return { show, leave, change };
    };
    for (const how of ["update", "upsert"] as const) {
      const two = upload();
      two.show("b", 0);
      two.change[how]();
      expect(two.leave("b").pct, how).toBe(90);

      // Changed before the third one came: its own content goes, the change stays.
      const three = upload();
      three.show("b", 0);
      three.change[how]();
      three.show("c", 10);
      expect(three.leave("c").pct, how).toBe(90);
      expect(three.leave("b").pct, how).toBe(90);

      // Changed while the third one is shown, and the middle one leaves first.
      const middle = upload();
      middle.show("b", 0);
      middle.show("c", 10);
      middle.change[how]();
      expect(middle.leave("b").pct, how).toBe(90);
      expect(middle.leave("c").pct, how).toBe(90);

      // Changed, and the middle one leaves under the third one.
      const under = upload();
      under.show("b", 0);
      under.change[how]();
      under.show("c", 10);
      expect(under.leave("b"), how).toEqual({ by: "c", pct: 10 });
      expect(under.leave("c").pct, how).toBe(90);
    }
  });

  it("refused, it can be opened and closed again by the same or another owner", async () => {
    for (const final of [true, false])
      for (const again of ["same", "other"]) {
        const { stack, open } = setup();
        const a = {};
        const b = again === "same" ? a : {};
        let allow = false;
        const layer = open(a);
        layer.addBlocker(() => allow);
        stack.release(layer, a, { final });
        await tick();
        expect(layer.state).toMatchObject({
          phase: "active",
          dismissing: false,
        });
        expect(open(b, 0, true)).toBe(layer);
        allow = true;
        stack.release(layer, b, { final });
        await tick();
        expect(stack.getSnapshot()).toHaveLength(0);
      }
  });

  it("after a final release, another owner keeps the layer, the same one does not", async () => {
    for (const again of ["same", "other"]) {
      const { stack, asked, open } = setup();
      const a = {};
      const layer = open(a);
      layer.addBlocker(() => (asked(), true));
      stack.release(layer, a, { final: true });
      expect(open(again === "same" ? a : {}, 0, true)).toBe(layer);
      await tick();
      expect(asked).toHaveBeenCalledTimes(again === "same" ? 1 : 0);
      expect(stack.getSnapshot()).toHaveLength(again === "same" ? 0 : 1);
    }
  });

  it("taken back by a subscriber during the notification, it can be released again", async () => {
    const { stack, asked, open } = setup();
    const a = {};
    const layer = open(a);
    layer.addBlocker(() => (asked(), true));
    const stop = stack.subscribe(() => {
      if (!layer.state.dismissing) return;
      stop();
      open(a, 0, true);
    });
    stack.release(layer, a);
    expect(layer.state.dismissing).toBe(false);
    stack.release(layer, a);
    await tick();
    expect(asked).toHaveBeenCalledTimes(1);
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("told to close and refused, a later unmount is taken back as usual", async () => {
    const { stack, asked, open } = setup();
    const a = {};
    const layer = open(a);
    const stop = layer.addBlocker(() => false);
    stack.release(layer, a, { final: true });
    await tick();
    stop();
    layer.addBlocker(asked);
    open(a, 0, true);
    stack.release(layer, a);
    open(a, 0, true);
    await tick();
    expect(asked).not.toHaveBeenCalled();
    expect(layer.state).toMatchObject({ phase: "active", dismissing: false });
  });

  it("after a final release, the same owner opens a new layer without upsert", async () => {
    const { stack, gate, asked, open } = setup();
    const a = {};
    const layer = open(a);
    layer.addBlocker(asked);
    stack.release(layer, a, { final: true });
    expect(open(a)).not.toBe(layer);
    gate.resolve(true);
    await tick();
    expect(layer.state.phase).toBe("dismissed");
  });

  it("an upsert without an owner takes nothing back", async () => {
    const { stack, gate, asked, open } = setup();
    const a = {};
    const layer = open(a);
    layer.addBlocker(asked);
    stack.release(layer, a);
    expect(open(undefined, 0, true)).toBe(layer);
    expect(stack.owns(layer, a)).toBe(true);
    gate.resolve(true);
    await tick();
    expect(layer.state.phase).toBe("dismissed");
  });
});

describe("LayerStack — gcTime", () => {
  it("restores data on re-open without re-running loadFn", async () => {
    let loadCalls = 0;
    const stack = new LayerStack<{ id: number }, boolean, Error, string>("s", {
      gcTime: 1000,
    });
    const a = stack.open({
      key: ["g"],
      payload: { id: 1 },
      loadFn: async () => {
        loadCalls++;
        return "data";
      },
    });
    await new Promise<void>((r) => setTimeout(r, 5));
    expect(stack.getSnapshot()[0]?.phase).toBe("active");
    await stack.dismiss(a, true);
    // Re-open same key within gcTime → data restored, no new loadFn call.
    const b = stack.open({
      key: ["g"],
      payload: { id: 1 },
      loadFn: async () => {
        loadCalls++;
        return "should-not-run";
      },
    });
    expect(stack.getSnapshot()[0]?.phase).toBe("active");
    expect(stack.getSnapshot()[0]?.data).toBe("data");
    expect(loadCalls).toBe(1);
    await stack.dismiss(b, true);
  });

  it("cached layer ends dismissed + settled after dismiss with gcTime", async () => {
    let loadCalls = 0;
    const stack = new LayerStack<{ id: number }, boolean, Error, string>("s", {
      gcTime: 1000,
    });
    const a = stack.open({
      key: ["g"],
      payload: { id: 1 },
      loadFn: async () => {
        loadCalls++;
        return "data";
      },
    });
    await new Promise<void>((r) => setTimeout(r, 5));
    await stack.dismiss(a, true);
    await new Promise<void>((r) => setTimeout(r, 5));
    expect(stack.getSnapshot()).toHaveLength(0);
    expect(a.state.phase).toBe("dismissed");
    expect(a.state.transition).toBe("settled");
    const b = stack.open({
      key: ["g"],
      payload: { id: 1 },
      loadFn: async () => {
        loadCalls++;
        return "should-not-run";
      },
    });
    expect(b.state.phase).toBe("active");
    expect(b.state.transition).toBe("settled");
    expect(loadCalls).toBe(1);
    await stack.dismiss(b, true);
  });

  it("parallel stack: same-key LWW restores most-recently-dismissed data", async () => {
    let loadCalls = 0;
    const stack = new LayerStack<{ id: number }, boolean, Error, string>("s", {
      gcTime: 1000,
    });
    const first = stack.open({
      key: ["dup"],
      payload: { id: 1 },
      loadFn: async () => {
        loadCalls++;
        return "first-data";
      },
    });
    const second = stack.open({
      key: ["dup"],
      payload: { id: 2 },
      loadFn: async () => {
        loadCalls++;
        return "second-data";
      },
    });
    await new Promise<void>((r) => setTimeout(r, 5));
    expect(stack.getSnapshot()).toHaveLength(2);
    await stack.dismiss(first, true);
    await stack.dismiss(second, true);

    const restored = stack.open({
      key: ["dup"],
      payload: { id: 3 },
      loadFn: async () => {
        loadCalls++;
        return "should-not-run";
      },
    });
    expect(stack.getSnapshot()[0]?.data).toBe("second-data");
    expect(loadCalls).toBe(2);
    await stack.dismiss(restored, true);
  });
});

describe("LayerStack — transitions", () => {
  it("enteringDelay 0 → settled immediately on open", () => {
    const stack = new LayerStack<{ n: number }, void>("s");
    stack.open({ key: ["a"], payload: { n: 1 } });
    expect(stack.getSnapshot()[0]?.transition).toBe("settled");
  });

  it("enteringDelay > 0 → entering then settled after delay", async () => {
    const stack = new LayerStack<{ n: number }, void>("s");
    stack.open({ key: ["a"], payload: { n: 1 }, enteringDelay: 5 });
    expect(stack.getSnapshot()[0]?.transition).toBe("entering");
    await new Promise<void>((r) => setTimeout(r, 10));
    expect(stack.getSnapshot()[0]?.transition).toBe("settled");
  });

  it("settle during entering → settled immediately, timer cleared", async () => {
    const stack = new LayerStack<{ n: number }, void>("s");
    const layer = stack.open({
      key: ["a"],
      payload: { n: 1 },
      enteringDelay: 50,
    });
    expect(stack.getSnapshot()[0]?.transition).toBe("entering");
    stack.settle(layer);
    expect(stack.getSnapshot()[0]?.transition).toBe("settled");
    await new Promise<void>((r) => setTimeout(r, 60));
    expect(stack.getSnapshot()[0]?.transition).toBe("settled");
  });

  it("settle during exiting → removes immediately before exitingDelay", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const layer = stack.open({
      key: ["a"],
      payload: { n: 1 },
      exitingDelay: 50,
    });
    await stack.dismiss(layer, true);
    expect(stack.getSnapshot()[0]?.phase).toBe("dismissed");
    expect(stack.getSnapshot()[0]?.transition).toBe("exiting");
    stack.settle(layer);
    expect(stack.getSnapshot()).toHaveLength(0);
    await new Promise<void>((r) => setTimeout(r, 60));
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("exitingDelay > 0 → dismissed + exiting until delay, then removed", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const layer = stack.open({
      key: ["a"],
      payload: { n: 1 },
      exitingDelay: 5,
    });
    await stack.dismiss(layer, true);
    expect(stack.getSnapshot()[0]?.phase).toBe("dismissed");
    expect(stack.getSnapshot()[0]?.transition).toBe("exiting");
    await new Promise<void>((r) => setTimeout(r, 10));
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("soft dismiss during exiting does not stick dismissing true", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const layer = stack.open({
      key: ["a"],
      payload: { n: 1 },
      exitingDelay: 50,
    });
    await stack.dismiss(layer, true);
    expect(stack.getSnapshot()[0]?.transition).toBe("exiting");
    expect(await stack.dismiss(layer, true)).toBe(true);
    expect(stack.getSnapshot()[0]?.dismissing).toBe(false);
  });

  it("force on a leaving layer changes nothing; the next exit keeps its time", async () => {
    const stack = new LayerStack<{ n: number }, number>("s", {
      scope: { strategy: "serial" },
    });
    const open = (key: string, exitingDelay = 0) =>
      stack.open({ key: [key], payload: { n: 0 }, exitingDelay });
    const a = open("a", 40);
    await stack.dismiss(a, 1);
    expect(await stack.dismiss(a, 2, { force: true })).toBe(true);
    expect(a.state.response).toBe(1);

    stack.settle(a);
    const b = open("b", 200);
    const c = open("c");
    await stack.dismiss(b, 3);
    await new Promise<void>((r) => setTimeout(r, 60));
    expect(stack.getSnapshot().map((l) => l.id)).toEqual([b.id]);
    expect(stack.getQueuedSnapshot().map((l) => l.id)).toEqual([c.id]);
    stack.settle(b);
    expect(stack.getSnapshot().map((l) => l.id)).toEqual([c.id]);
  });

  it("closed while it enters, it stays exiting until it is removed", async () => {
    const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
    type Stack = LayerStack<{ n: number }, boolean>;
    type Opened = ReturnType<Stack["open"]>;
    const ways: Array<(stack: Stack, layer: Opened) => Promise<unknown>> = [
      (stack, layer) => stack.dismiss(layer, true),
      (stack, layer) => stack.dismiss(layer, true, { force: true }),
      (stack) => stack.dismissAll(true),
      (stack) => stack.dismissAll(true, { mode: "stopAtBlocked" }),
      (stack) => stack.dismissAll(true, { mode: "force" }),
    ];
    await Promise.all(
      ways.flatMap((close) =>
        ["exitingDelay", "settle"].map(async (end) => {
          const stack: Stack = new LayerStack("s");
          const layer = stack.open({
            key: ["a"],
            payload: { n: 1 },
            enteringDelay: 15,
            exitingDelay: 60,
          });
          const seen: string[] = [];
          stack.subscribe(() => {
            seen.push(...stack.getSnapshot().map((l) => l.transition));
          });
          await close(stack, layer);
          expect(layer.enterTimer).toBeUndefined();
          await wait(30);
          expect(stack.getSnapshot()[0]?.transition).toBe("exiting");
          if (end === "settle") stack.settle(layer);
          else await wait(50);
          expect(stack.getSnapshot()).toHaveLength(0);
          expect(seen.filter((t) => t === "settled")).toEqual([]);
        }),
      ),
    );
  });

  it("a layer that leaves while it enters takes its timer with it", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s", {
      scope: { strategy: "serial", onLoadError: "advance" },
    });
    const instant = stack.open({
      key: ["a"],
      payload: { n: 1 },
      enteringDelay: 10_000,
    });
    await stack.dismiss(instant, true);
    expect(instant.enterTimer).toBeUndefined();

    const failed = stack.open({
      key: ["b"],
      payload: { n: 1 },
      enteringDelay: 10_000,
      loadFn: () => Promise.reject(new Error("gone")),
    });
    await expect(failed.promise.promise).rejects.toThrow("gone");
    expect(failed.enterTimer).toBeUndefined();
    expect(stack.getSnapshot()).toHaveLength(0);

    const leaving = stack.open({
      key: ["c"],
      payload: { n: 1 },
      exitingDelay: 10_000,
    });
    await stack.dismiss(leaving, true);
    expect(leaving.exitTimer).toBeDefined();
    await stack.cancelAll();
    expect(leaving.exitTimer).toBeUndefined();
  });

  it("closed by a listener while it opens, it gets no timer and starts no load", async () => {
    const client = new LayerClient();
    const stack = client.getStack("s");
    const loadFn = mock(() => 1);
    const stop = client.subscribeNotify(({ action, active }) => {
      if (action !== "open") return;
      void stack.dismiss(stack.getLayer(active[0]!.id)!, undefined, {
        force: true,
      });
    });
    const layer = stack.open({
      key: ["a"],
      payload: 0,
      enteringDelay: 5,
      exitingDelay: 10_000,
      loadFn,
    });
    stop();
    expect(layer.enterTimer).toBeUndefined();
    expect(loadFn).not.toHaveBeenCalled();
    await new Promise<void>((r) => setTimeout(r, 15));
    expect(stack.getSnapshot()[0]?.transition).toBe("exiting");
    stack.settle(layer);
  });

  it("settle during entering leaves phase untouched (pending load)", async () => {
    const stack = new LayerStack<{ id: number }, void, Error, string>("s");
    const layer = stack.open({
      key: ["d"],
      payload: { id: 1 },
      enteringDelay: 50,
      loadFn: async () => {
        await new Promise<void>((r) => setTimeout(r, 100));
        return "loaded";
      },
    });
    expect(stack.getSnapshot()[0]?.phase).toBe("pending");
    expect(stack.getSnapshot()[0]?.transition).toBe("entering");
    stack.settle(layer);
    expect(stack.getSnapshot()[0]?.phase).toBe("pending");
    expect(stack.getSnapshot()[0]?.transition).toBe("settled");
  });
});

describe("LayerStack — validate", () => {
  /** Raw open input before slice B conditional payload typing. */
  const raw = <P>(payload: unknown) => payload as P;

  it("valid + coercion: plain-fn validator stores parsed output", () => {
    const stack = new LayerStack<{ id: number }, void>("s");
    const validate = (input: unknown) => {
      const raw = input as { id: string };
      return { id: Number(raw.id) };
    };
    stack.open({ key: ["v"], payload: raw({ id: "42" }), validate });
    expect(stack.getSnapshot()[0]?.payload).toEqual({ id: 42 });
  });

  it("valid + coercion: Standard-Schema-shaped validator stores parsed output", () => {
    const stack = new LayerStack<{ id: number }, void>("s");
    const validate = {
      "~standard": {
        version: 1 as const,
        vendor: "test",
        validate: (v: unknown) => {
          const raw = v as { id: string };
          if (!raw?.id) {
            return { issues: [{ message: "id required" }] };
          }
          return { value: { id: Number(raw.id) } };
        },
      },
    };
    stack.open({ key: ["v"], payload: raw({ id: "7" }), validate });
    expect(stack.getSnapshot()[0]?.payload).toEqual({ id: 7 });
  });

  it("invalid → reject + no mount (plain fn)", async () => {
    const stack = new LayerStack<{ id: number }, void>("s");
    const validate = () => {
      throw new Error("bad input");
    };
    const layer = stack.open({
      key: ["bad"],
      payload: { id: 1 },
      validate,
    });
    const err = await layer.promise.promise.catch((e: unknown) => e);
    expect(isPayloadValidationError(err)).toBe(true);
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("invalid → reject + no mount (Standard Schema issues)", async () => {
    const stack = new LayerStack<{ id: number }, void>("s");
    const validate = {
      "~standard": {
        version: 1 as const,
        vendor: "test",
        validate: () => ({ issues: [{ message: "invalid", path: ["id"] }] }),
      },
    };
    const layer = stack.open({
      key: ["bad"],
      payload: raw({ id: "x" }),
      validate,
    });
    const err = await layer.promise.promise.catch((e: unknown) => e);
    expect(isPayloadValidationError(err)).toBe(true);
    expect((err as PayloadValidationError).issues[0]?.message).toBe("invalid");
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("async schema → reject with config error", async () => {
    const stack = new LayerStack<{ id: number }, void>("s");
    const validate = {
      "~standard": {
        version: 1 as const,
        vendor: "test",
        validate: () => Promise.resolve({ value: { id: 1 } }),
      },
    };
    const layer = stack.open({
      key: ["async"],
      payload: { id: 1 },
      validate,
    });
    await expect(layer.promise.promise).rejects.toThrow(/async/i);
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("a function with `~standard` is a schema; any other function is called", async () => {
    const open = (validate: unknown) => {
      const stack = new LayerStack<unknown>("s");
      const { promise } = stack.open({
        key: ["a"],
        payload: 1,
        validate: validate as never,
      }).promise;
      const shown = stack.getSnapshot().map((l) => l.payload);
      return { shown, error: () => promise.catch((e: unknown) => e) };
    };
    const callable = (issues?: Array<{ message: string }>) =>
      Object.assign(() => "called", {
        "~standard": { validate: () => ({ value: "checked", issues }) },
      });
    expect(open(callable()).shown).toEqual(["checked"]);
    const refused = open(callable([{ message: "no" }]));
    expect(refused.shown).toEqual([]);
    expect(isPayloadValidationError(await refused.error())).toBe(true);

    const plain = () => "called";
    const throws = () => {
      throw new Error("looked at");
    };
    for (const odd of [
      plain,
      Object.assign(() => "called", { "~standard": undefined }),
      Object.defineProperty(() => "called", "~standard", { get: throws }),
      new Proxy(plain, { get: throws, has: throws }),
    ])
      expect(open(odd).shown).toEqual(["called"]);

    class NoSchema {
      static get "~standard"() {
        return throws();
      }
    }
    // It cannot be called, and says so.
    expect(isPayloadValidationError(await open(NoSchema).error())).toBe(true);
  });

  it("whatever is async is refused with the same error, and leaves no unhandled rejection", async () => {
    const unhandled: unknown[] = [];
    const collect = (reason: unknown) => void unhandled.push(reason);
    process.on("unhandledRejection", collect);
    const OtherPromise = runInNewContext("Promise") as PromiseConstructor;
    const thenable = {
      then: (_: unknown, fail: (reason: unknown) => void) => fail("no"),
    };
    const asyncs: Array<() => unknown> = [
      async () => ({ value: { n: 1 } }),
      async () => {
        throw new Error("refused by the server");
      },
      () => OtherPromise.reject(new Error("another realm")),
      () => thenable,
    ];
    const messages = new Set<string>();
    for (const run of asyncs)
      for (const validate of [
        run,
        { "~standard": { version: 1, vendor: "test", validate: run } },
        // Like arktype, when a schema ends in an async function.
        { "~standard": { validate: () => ({ value: run() }) } },
      ]) {
        const stack = new LayerStack<{ n: number }>("s");
        const layer = stack.open({
          key: ["a"],
          payload: { n: 1 },
          validate: validate as never,
        });
        const error = await layer.promise.promise.catch((e: unknown) => e);
        expect(isPayloadValidationError(error)).toBe(false);
        messages.add((error as Error).message);
        expect(stack.getSnapshot()).toEqual([]);
      }
    await new Promise((r) => setTimeout(r));
    process.off("unhandledRejection", collect);
    expect([...messages]).toEqual([
      "[layers] Async payload validation is not supported — use a synchronous schema.",
    ]);
    expect(unhandled).toEqual([]);
  });

  it("upsert re-validates and stores parsed output", () => {
    const stack = new LayerStack<{ id: number }, void>("s");
    const validate = (input: unknown) => {
      const raw = input as { id: string };
      return { id: Number(raw.id) };
    };
    stack.open({
      key: ["toast"],
      payload: raw({ id: "1" }),
      validate,
      upsert: true,
    });
    stack.open({
      key: ["toast"],
      payload: raw({ id: "99" }),
      validate,
      upsert: true,
    });
    const snap = stack.getSnapshot();
    expect(snap).toHaveLength(1);
    expect(snap[0]?.payload).toEqual({ id: 99 });
  });

  it("upsert with invalid payload rejects and leaves existing layer unchanged", async () => {
    const stack = new LayerStack<{ id: number }, void>("s");
    const validate = (input: unknown) => {
      const raw = input as { id: string };
      if (raw.id === "bad") throw new Error("invalid");
      return { id: Number(raw.id) };
    };
    stack.open({
      key: ["toast"],
      payload: raw({ id: "1" }),
      validate,
      upsert: true,
    });
    const layer = stack.open({
      key: ["toast"],
      payload: raw({ id: "bad" }),
      validate,
      upsert: true,
    });
    const err = await layer.promise.promise.catch((e: unknown) => e);
    expect(isPayloadValidationError(err)).toBe(true);
    expect(stack.getSnapshot()).toHaveLength(1);
    expect(stack.getSnapshot()[0]?.payload).toEqual({ id: 1 });
  });

  it("upsert with invalid payload rejects and leaves the waiting layer unchanged", async () => {
    const stack = new LayerStack<{ id: number }, void>("s", {
      scope: { strategy: "serial" },
    });
    const validate = (input: unknown) => {
      const { id } = input as { id: string };
      if (id === "bad") throw new Error("invalid");
      return { id: Number(id) };
    };
    const open = (id: string) =>
      stack.open({
        key: ["toast"],
        payload: raw({ id }),
        validate,
        upsert: true,
      });
    stack.open({ key: ["a"], payload: { id: 0 } });
    open("1");
    open("2");
    expect(stack.getQueuedSnapshot().map((l) => l.payload)).toEqual([
      { id: 2 },
    ]);
    const err = await open("bad").promise.promise.catch((e: unknown) => e);
    expect(isPayloadValidationError(err)).toBe(true);
    expect(stack.getQueuedSnapshot().map((l) => l.payload)).toEqual([
      { id: 2 },
    ]);
  });
});

function deferred<T = void>(): {
  promise: Promise<T>;
  resolve: (value: T) => void;
} {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

describe("one question at a time", () => {
  /** Opens a layer whose blocker waits for the test. */
  function setup() {
    const stack = new LayerStack<number, string>("s");
    const layer = stack.open({ key: ["a"], payload: 1 });
    const questions: Array<(allow: boolean) => void> = [];
    layer.addBlocker(() => new Promise((answer) => questions.push(answer)));
    /** Calls `run` once, while the stack tells of `dismissing`. */
    const whileDismissing = (run: () => void) => {
      let told = false;
      stack.subscribe(() => {
        if (told || !stack.getSnapshot()[0]?.dismissing) return;
        told = true;
        run();
      });
    };
    return { stack, layer, questions, whileDismissing };
  }
  const tick = () => new Promise((r) => setTimeout(r));

  it("a subscriber that closes the layer too joins the question", async () => {
    for (const allow of [true, false]) {
      const { stack, layer, questions, whileDismissing } = setup();
      const all: Array<Promise<unknown>> = [];
      whileDismissing(() => {
        all.push(stack.dismiss(layer, "second"), stack.dismissAll("third"));
      });
      const first = stack.dismiss(layer, "first");
      await tick();
      expect(questions).toHaveLength(1);
      questions[0]!(allow);
      expect(await first).toBe(allow);
      expect(await all[0]).toBe(allow);
      await all[1];
      expect(stack.getSnapshot()).toHaveLength(allow ? 0 : 1);
      if (allow) expect(await layer.promise.promise).toBe("first");
      // It can be closed later.
      else {
        const again = stack.dismiss(layer, "again");
        await tick();
        questions[1]!(true);
        expect(await again).toBe(true);
      }
    }
  });

  it("a listener that closes the layer while a blocker runs is not taken for the blocker", async () => {
    for (const how of ["update", "open"])
      for (const from of ["subscribe", "subscribeNotify"]) {
        const client = new LayerClient();
        const stack = client.ensureStack("s") as unknown as LayerStack<
          number,
          string
        >;
        const layer = stack.open({ key: ["a"], payload: 1 });
        let armed = false;
        let closing: Promise<boolean> | undefined;
        layer.addBlocker(() => {
          armed = true;
          if (how === "update") stack.update(layer, 2);
          else stack.open({ key: ["b"], payload: 1 });
          return false;
        });
        const close = () => {
          if (armed) closing ??= stack.dismiss(layer, "listener");
        };
        if (from === "subscribe") stack.subscribe(close);
        else client.subscribeNotify(close);
        expect(await stack.dismiss(layer, "first")).toBe(false);
        expect(await closing).toBe(false);
        expect(stack.getLayer(layer.id)).toBe(layer);
      }
  });

  it("two blockers that close each other's layer don't wait for each other", async () => {
    const stack = new LayerStack<number, string>("s");
    const [a, b] = ["a", "b"].map((key) =>
      stack.open({ key: [key], payload: 1 }),
    ) as [Layer<number, string>, Layer<number, string>];
    let asked = 0;
    for (const [own, other] of [
      [a, b],
      [b, a],
    ] as const)
      own.addBlocker(async () => {
        asked++;
        await stack.dismiss(other, "other");
        return true;
      });
    const closed = await Promise.race([
      stack.dismiss(a, "first"),
      new Promise((r) => setTimeout(r, 50, "hangs")),
    ]);
    expect(closed).toBe(true);
    expect(asked).toBe(2);
    expect(stack.getSnapshot()).toEqual([]);
  });

  it("a blocker further up is never skipped, in one stack or in two", async () => {
    for (const same of [true, false]) {
      const first = new LayerStack<number, string>("s");
      const second = same ? first : new LayerStack<number, string>("t");
      const a = first.open({ key: ["a"], payload: 1 });
      const b = second.open({ key: ["b"], payload: 1 });
      a.addBlocker(() => {
        void second.dismiss(b, "from a");
        return false;
      });
      b.addBlocker(() => {
        void first.dismiss(a, "from b");
        return false;
      });
      expect(await first.dismiss(a, "first")).toBe(false);
      await new Promise((r) => setTimeout(r));
      expect(first.getLayer(a.id)).toBe(a);
      expect(second.getLayer(b.id)).toBe(b);
    }
  });

  it("a blocker that closes its own layer doesn't wait for itself; the others are asked", async () => {
    for (const all of [false, true])
      for (const other of [undefined, true, false]) {
        const stack = new LayerStack<number, string>("s");
        const layer = stack.open({ key: ["a"], payload: 1 });
        let asked = 0;
        layer.addBlocker(async () => {
          asked++;
          await (all ? stack.dismissAll("own") : stack.dismiss(layer, "own"));
          return true;
        });
        if (other !== undefined) stack.addBlocker(async () => other);
        const closed = await Promise.race([
          stack.dismiss(layer, "first"),
          new Promise((r) => setTimeout(r, 50, "hangs")),
        ]);
        expect(closed).toBe(other !== false);
        expect(asked).toBe(1);
        if (other !== false) expect(await layer.promise.promise).toBe("own");
        // It is over, and the next close asks again.
        else {
          expect(layer.state.dismissing).toBe(false);
          expect(await stack.dismiss(layer, "again")).toBe(false);
          expect(asked).toBe(2);
        }
      }
  });

  it("a blocker that is asked after another one can close its own layer too", async () => {
    for (const where of ["layer", "stack"]) {
      const stack = new LayerStack<number, string>("s");
      const layer = stack.open({ key: ["a"], payload: 1 });
      layer.addBlocker(async () => true);
      const closes = async () => {
        await stack.dismiss(layer, "own");
        return true;
      };
      if (where === "layer") layer.addBlocker(closes);
      else stack.addBlocker(closes);
      const closed = await Promise.race([
        stack.dismiss(layer, "first"),
        new Promise((r) => setTimeout(r, 50, "hangs")),
      ]);
      expect(closed).toBe(true);
      expect(await layer.promise.promise).toBe("own");
    }
  });

  it("an owner that lets go meanwhile asks no second question", async () => {
    const { stack, questions, whileDismissing } = setup();
    const owner = {};
    const layer = stack.open({ key: ["b"], payload: 1, owner });
    layer.addBlocker(() => new Promise((answer) => questions.push(answer)));
    whileDismissing(() => {});
    stack.subscribe(() => {
      if (layer.state.dismissing) stack.release(layer, owner);
    });
    const first = stack.dismiss(layer, "first");
    await tick();
    expect(questions).toHaveLength(1);
    questions[0]!(true);
    expect(await first).toBe(true);
    expect(await layer.promise.promise).toBe("first");
  });
});

describe("LayerStack — blockers", () => {
  it("instance blocker veto keeps layer open", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const layer = stack.open({ key: ["a"], payload: { n: 1 } });
    layer.addBlocker(() => false);
    const ok = await stack.dismiss(layer, true);
    expect(ok).toBe(false);
    expect(stack.getSnapshot()).toHaveLength(1);
    expect(stack.getSnapshot()[0]?.phase).toBe("active");
  });

  it("stack blocker veto keeps layer open", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const layer = stack.open({ key: ["a"], payload: { n: 1 } });
    stack.addBlocker(() => false);
    const ok = await stack.dismiss(layer, true);
    expect(ok).toBe(false);
    expect(stack.getSnapshot()).toHaveLength(1);
  });

  it("disposer removes a blocker so dismiss succeeds", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const layer = stack.open({ key: ["a"], payload: { n: 1 } });
    const dispose = layer.addBlocker(() => false);
    expect(await stack.dismiss(layer, true)).toBe(false);
    dispose();
    expect(await stack.dismiss(layer, true)).toBe(true);
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("async predicate awaited — allow dismisses, veto keeps open", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const layer = stack.open({ key: ["a"], payload: { n: 1 } });
    const allow = deferred<boolean>();
    layer.addBlocker(() => allow.promise);
    const pending = stack.dismiss(layer, true);
    allow.resolve(true);
    expect(await pending).toBe(true);
    expect(stack.getSnapshot()).toHaveLength(0);

    const layer2 = stack.open({ key: ["b"], payload: { n: 2 } });
    const deny = deferred<boolean>();
    layer2.addBlocker(() => deny.promise);
    const pending2 = stack.dismiss(layer2, true);
    deny.resolve(false);
    expect(await pending2).toBe(false);
    expect(stack.getSnapshot()).toHaveLength(1);
  });

  it("{ force: true } bypasses a veto", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const layer = stack.open({ key: ["a"], payload: { n: 1 } });
    layer.addBlocker(() => false);
    expect(await stack.dismiss(layer, true, { force: true })).toBe(true);
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("dedupes concurrent dismiss calls on the same layer", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const layer = stack.open({ key: ["a"], payload: { n: 1 } });
    const gate = deferred<boolean>();
    let checks = 0;
    layer.addBlocker(() => {
      checks++;
      return gate.promise;
    });
    const first = stack.dismiss(layer, true);
    const second = stack.dismiss(layer, true);
    expect(first).toBe(second);
    gate.resolve(true);
    expect(await first).toBe(true);
    expect(checks).toBe(1);
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("fail-closed: throwing predicate vetoes dismiss", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const layer = stack.open({ key: ["a"], payload: { n: 1 } });
    layer.addBlocker(() => {
      throw new Error("boom");
    });
    const warn = console.warn;
    console.warn = () => {};
    try {
      expect(await stack.dismiss(layer, true)).toBe(false);
    } finally {
      console.warn = warn;
    }
    expect(stack.getSnapshot()).toHaveLength(1);
  });

  it("dismissing toggles true during async predicate then false on veto", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const layer = stack.open({ key: ["a"], payload: { n: 1 } });
    const gate = deferred<boolean>();
    layer.addBlocker(() => gate.promise);
    const pending = stack.dismiss(layer, true);
    await Promise.resolve();
    expect(stack.getSnapshot()[0]?.dismissing).toBe(true);
    gate.resolve(false);
    expect(await pending).toBe(false);
    expect(stack.getSnapshot()[0]?.dismissing).toBe(false);
  });

  it("dismissAll skipBlocked closes unblocked and leaves blocked", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const a = stack.open({ key: ["a"], payload: { n: 1 } });
    const b = stack.open({ key: ["b"], payload: { n: 2 } });
    b.addBlocker(() => false);
    await stack.dismissAll(true, { mode: "skipBlocked" });
    expect(stack.getSnapshot()).toHaveLength(1);
    expect(stack.getSnapshot()[0]?.payload.n).toBe(2);
    expect(await a.promise.promise).toBe(true);
    let bResolved = false;
    void b.promise.promise.then(() => {
      bResolved = true;
    });
    await Promise.resolve();
    expect(bResolved).toBe(false);
    await stack.dismiss(b, true, { force: true });
  });

  it("dismissAll stopAtBlocked halts at first blocked layer", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const a = stack.open({ key: ["a"], payload: { n: 1 } });
    const b = stack.open({ key: ["b"], payload: { n: 2 } });
    const c = stack.open({ key: ["c"], payload: { n: 3 } });
    b.addBlocker(() => false);
    await stack.dismissAll(true, { mode: "stopAtBlocked" });
    expect(stack.getSnapshot()).toHaveLength(2);
    expect(stack.getSnapshot()[0]?.payload.n).toBe(2);
    expect(stack.getSnapshot()[1]?.payload.n).toBe(3);
    expect(await a.promise.promise).toBe(true);
    await stack.dismiss(b, true, { force: true });
    await stack.dismiss(c, true);
    void c;
  });

  it("dismissAll force closes all layers despite blockers", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const a = stack.open({ key: ["a"], payload: { n: 1 } });
    const b = stack.open({ key: ["b"], payload: { n: 2 } });
    a.addBlocker(() => false);
    b.addBlocker(() => false);
    await stack.dismissAll(true, { mode: "force" });
    expect(stack.getSnapshot()).toHaveLength(0);
    expect(await a.promise.promise).toBe(true);
    expect(await b.promise.promise).toBe(true);
  });

  describe("a layer that leaves while its blockers are undecided", () => {
    const modes = ["skipBlocked", "stopAtBlocked", "force"] as const;
    /** `"waits"` when the promise has not ended a moment later. */
    const outcome = <T>(promise: Promise<T>): Promise<T | "waits"> =>
      Promise.race([
        promise,
        new Promise<"waits">((r) => setTimeout(() => r("waits"), 5)),
      ]);

    function asking(strategy: "serial" | "parallel" = "parallel") {
      const stack = new LayerStack<{ n: number }, string>("s", {
        scope: { strategy },
      });
      const open = (key: string) =>
        stack.open({ key: [key], payload: { n: 1 }, exitingDelay: 10_000 });
      const gate = deferred<boolean>();
      return { stack, open, gate };
    }

    it("closed by force: that dismissal ends, and so does dismissAll in each mode", async () => {
      for (const mode of modes) {
        const { stack, open, gate } = asking();
        const layer = open("a");
        const other = open("b");
        layer.addBlocker(() => gate.promise);
        const asked = stack.dismiss(layer, "asked");
        await stack.dismiss(layer, "forced", { force: true });
        expect(await outcome(asked)).toBe(true);
        expect(await outcome(stack.dismissAll("all", { mode }))).not.toBe(
          "waits",
        );
        expect(await layer.promise.promise).toBe("forced");
        expect(await other.promise.promise).toBe("all");
        stack.settle(layer);
        stack.settle(other);
      }
    });

    it("dismissAll waits for the question on the screen, and ends when force takes it away", async () => {
      for (const mode of ["skipBlocked", "stopAtBlocked"] as const) {
        const { stack, open, gate } = asking();
        const layer = open("a");
        layer.addBlocker(() => gate.promise);
        const all = stack.dismissAll("all", { mode });
        expect(await outcome(all)).toBe("waits");
        expect(layer.state.dismissing).toBe(true);
        await stack.dismiss(layer, "forced", { force: true });
        expect(await outcome(all)).not.toBe("waits");
        expect(await layer.promise.promise).toBe("forced");
        stack.settle(layer);
      }
    });

    it("an answer that comes later changes nothing and asks no further blocker", async () => {
      for (const answer of [true, false]) {
        const { stack, open, gate } = asking();
        const layer = open("a");
        const asked: string[] = [];
        layer.addBlocker(() => {
          asked.push("first");
          return gate.promise;
        });
        layer.addBlocker(() => asked.push("second") > 0);
        const dismissed = stack.dismiss(layer, "asked");
        await stack.dismiss(layer, "forced", { force: true });
        const { state } = layer;
        const events: string[] = [];
        stack.onNotify = (e) => events.push(e.action);
        gate.resolve(answer);
        expect(await dismissed).toBe(true);
        await new Promise((r) => setTimeout(r, 0));
        expect(layer.state).toBe(state);
        expect(state.response).toBe("forced");
        expect(asked).toEqual(["first"]);
        expect(events).toEqual([]);
        stack.settle(layer);
      }
    });

    it("a blocker that closes its own layer by force ends the question", async () => {
      const { stack, open } = asking();
      const layer = open("a");
      let asked = 0;
      layer.addBlocker(() => stack.dismiss(layer, "forced", { force: true }));
      layer.addBlocker(() => ++asked > 0);
      expect(await stack.dismiss(layer, "asked")).toBe(true);
      expect(await layer.promise.promise).toBe("forced");
      expect(asked).toBe(0);
      stack.settle(layer);
    });

    it("cancelled, drained from the queue or dropped by a failed load, it ends too", async () => {
      const leave: Array<
        (stack: ReturnType<typeof asking>["stack"]) => unknown
      > = [
        (stack) => stack.cancelAll(),
        (stack) => stack.cancelQueued(["b"], "cancelled"),
        (stack) => stack.dismissAll("all", { mode: "force" }),
      ];
      for (const run of leave) {
        const { stack, open, gate } = asking("serial");
        void open("a").promise.promise.catch(() => {});
        const waiting = open("b");
        waiting.addBlocker(() => gate.promise);
        const asked = stack.dismiss(waiting, "asked");
        await run(stack);
        expect(await outcome(asked)).toBe(true);
        expect(waiting.state.dismissing).toBe(false);
        await stack.cancelAll();
      }

      const stack = new LayerStack<number, string>("s", {
        scope: { strategy: "serial", onLoadError: "advance" },
      });
      let fail!: (error: Error) => void;
      const layer = stack.open({
        key: ["a"],
        payload: 0,
        loadFn: () => new Promise((_, reject) => (fail = reject)),
      });
      layer.addBlocker(() => new Promise<boolean>(() => {}));
      const all = stack.dismissAll("all");
      fail(new Error("gone"));
      await expect(layer.promise.promise).rejects.toThrow("gone");
      expect(await outcome(all)).not.toBe("waits");
    });
  });

  it("without blockers, a dismissal takes no longer than two microtasks", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s");
    const layer = stack.open({ key: ["a"], payload: { n: 1 } });
    void stack.dismiss(layer, true);
    await Promise.resolve();
    await Promise.resolve();
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("cancelQueued ignores blockers", async () => {
    const stack = new LayerStack<{ n: number }, boolean>("s", {
      scope: { strategy: "serial" },
    });
    stack.open({ key: ["a"], payload: { n: 1 } });
    const b = stack.open({ key: ["b"], payload: { n: 2 } });
    stack.addBlocker(() => false);
    const bp = b.promise.promise;
    expect(stack.cancelQueued(["b"], false)).toBe(true);
    expect(await bp).toBe(false);
    expect(stack.getQueuedSnapshot()).toHaveLength(0);
  });

  it("cached-layer restore ignores blockers on re-open dismiss", async () => {
    let loadCalls = 0;
    const stack = new LayerStack<{ id: number }, boolean, Error, string>("s", {
      gcTime: 1000,
    });
    const a = stack.open({
      key: ["g"],
      payload: { id: 1 },
      loadFn: async () => {
        loadCalls++;
        return "data";
      },
    });
    await new Promise<void>((r) => setTimeout(r, 5));
    await stack.dismiss(a, true);
    const b = stack.open({
      key: ["g"],
      payload: { id: 1 },
      loadFn: async () => "should-not-run",
    });
    b.addBlocker(() => false);
    expect(await stack.dismiss(b, true)).toBe(false);
    expect(stack.getSnapshot()).toHaveLength(1);
    expect(loadCalls).toBe(1);
  });
});

describe("LayerClient", () => {
  it("open returns a promise that resolves on dismiss", async () => {
    const client = new LayerClient();
    const confirm = layerOptions<{ n: number }, boolean>({
      stack: "confirm",
      key: ["confirm", "x"],
    });
    const pending = client.open({ ...confirm, payload: { n: 1 } });
    const stack = client.getStack("confirm") as unknown as LayerStack<
      { n: number },
      boolean
    >;
    const layer = stack.find(["confirm", "x"]);
    expect(layer).toBeDefined();
    await stack.dismiss(layer!, true);
    expect(await pending).toBe(true);
  });

  it("stacks are isolated by id", () => {
    const client = new LayerClient();
    client.open({ key: ["a"], payload: 1, stack: "modal" });
    client.open({ key: ["b"], payload: 2, stack: "toast" });
    expect(client.getStack("modal").getSnapshot()).toHaveLength(1);
    expect(client.getStack("toast").getSnapshot()).toHaveLength(1);
  });
});

describe("an owner that lets go while an answer is undecided", () => {
  async function setup(opts?: { final: boolean }) {
    const stack = new LayerStack<number, string>("s");
    const owner = {};
    const layer = stack.open({ key: ["a"], payload: 1, owner });
    let decide!: (allow: boolean) => void;
    layer.addBlocker(() => new Promise((r) => (decide = r)));
    const closed = stack.dismiss(layer, "yes");
    stack.release(layer, owner, opts);
    const again = stack.open({ key: ["a"], payload: 2, owner });
    await new Promise((r) => setTimeout(r));
    return { stack, owner, layer, again, closed, decide };
  }

  it("gets the same layer when it opens again, and the answer still counts", async () => {
    for (const allow of [true, false]) {
      const { stack, owner, layer, again, closed, decide } = await setup();
      expect(again).toBe(layer);
      expect(stack.owns(layer, owner)).toBe(true);
      decide(allow);
      expect(await closed).toBe(allow);
      expect(stack.getSnapshot()).toHaveLength(allow ? 0 : 1);
      if (allow) expect(await layer.promise.promise).toBe("yes");
    }
  });

  it("gets a new layer if another component has taken the first one over", async () => {
    const stack = new LayerStack<string, string>("s");
    const [a, b] = [{}, {}];
    const key = ["a"];
    const layer = stack.open({ key, payload: "A", owner: a });
    let decide!: (allow: boolean) => void;
    layer.addBlocker(() => new Promise((r) => (decide = r)));
    stack.release(layer, a);
    expect(stack.open({ key, payload: "B", owner: b, upsert: true })).toBe(
      layer,
    );
    await new Promise((r) => setTimeout(r));
    const closed = stack.dismiss(layer, "for B");
    expect(stack.open({ key, payload: "A", owner: a })).not.toBe(layer);
    expect(stack.owns(layer, a)).toBe(false);
    expect(stack.getSnapshot().map((l) => l.payload)).toEqual(["B", "A"]);
    decide(true);
    expect(await closed).toBe(true);
    expect(stack.getSnapshot().map((l) => l.payload)).toEqual(["A"]);
  });

  it("gets a new layer if it was told to close", async () => {
    const { stack, layer, again, closed, decide } = await setup({
      final: true,
    });
    expect(again).not.toBe(layer);
    decide(true);
    expect(await closed).toBe(true);
    expect(stack.getSnapshot().map((l) => l.payload)).toEqual([2]);
  });
});
