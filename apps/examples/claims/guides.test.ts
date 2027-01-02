/** What the guides say about Layers, one test for each sentence that could be wrong. */
import {
  createLayer,
  createLayerGroup,
  isLayerCancelledError,
  isLayerKeyError,
  isPayloadValidationError,
  LayerClient,
  layerOptions,
} from "@stainless-code/react-layers";
import { describe, expect, test, vi } from "vitest";
import * as z from "zod";

const serial = () =>
  new LayerClient({
    defaultStackOptions: { default: { scope: { strategy: "serial" } } },
  });
const ask = layerOptions<{ title: string; more?: string }, boolean>({
  key: ["ask"],
});
const wait = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));

describe("change what is open", () => {
  test("update merges, upsert replaces", async () => {
    const layer = createLayer(ask, new LayerClient());
    const first = layer.open({ title: "a", more: "b" });
    layer.update({ title: "c" });
    expect(layer.current?.state.payload).toEqual({ title: "c", more: "b" });
    const second = layer.upsert({ title: "d" });
    expect(layer.current?.state.payload).toEqual({ title: "d" });
    expect(layer.stack.getSnapshot()).toHaveLength(1);
    await layer.dismiss(true);
    expect(await Promise.all([first, second])).toEqual([true, true]);
  });
  test("update without an open layer does nothing, upsert opens", () => {
    const layer = createLayer(ask, new LayerClient());
    layer.update({ title: "x" });
    expect(layer.stack.getSnapshot()).toHaveLength(0);
    void layer.upsert({ title: "y" });
    expect(layer.stack.getSnapshot()).toHaveLength(1);
  });
  test("after dismiss, a late update changes nothing, also not the next", async () => {
    const layer = createLayer(ask, new LayerClient());
    void layer.open({ title: "a" });
    void layer.dismiss(true);
    layer.update({ title: "late" });
    void layer.open({ title: "next" });
    layer.update({ more: "yes" });
    expect(layer.current?.state.payload).toEqual({
      title: "next",
      more: "yes",
    });
  });
  test("update reaches a waiting layer, and an id exactly one", () => {
    const client = serial();
    const layer = createLayer(ask, client);
    void createLayer({ ...ask, key: ["other"] }, client).open({ title: "o" });
    void layer.open({ title: "a" });
    layer.update({ more: "waits" });
    expect(layer.stack.getQueuedSnapshot()[0]?.payload).toEqual({
      title: "a",
      more: "waits",
    });
    void layer.open({ title: "b" });
    const id = layer.stack.getQueuedSnapshot()[0]!.id;
    layer.update({ more: "first" }, { id });
    expect(
      layer.stack.getQueuedSnapshot().map(({ payload }) => payload.more),
    ).toEqual(["first", undefined]);
  });
  test("the same key with another object order is the same layer", () => {
    const client = new LayerClient();
    void client.open({ key: [{ a: 1, b: 2 }], payload: 1, upsert: true });
    void client.open({ key: [{ b: 2, a: 1 }], payload: 2, upsert: true });
    expect(client.getStack().getSnapshot()).toHaveLength(1);
  });
});

describe("one at a time", () => {
  test("the next comes when the one before has gone, also its animation", async () => {
    const client = serial();
    const layer = createLayer({ ...ask, exitingDelay: 30 }, client);
    void layer.open({ title: "a" });
    void layer.open({ title: "b" });
    await layer.dismiss(true);
    expect(layer.stack.getSnapshot()[0]?.payload.title).toBe("a");
    await wait(50);
    expect(layer.stack.getSnapshot()[0]?.payload.title).toBe("b");
  });
  test("cancelQueued answers the oldest, or the one with the id", async () => {
    const layer = createLayer(ask, serial());
    void layer.open({ title: "a" });
    const [b, c] = [layer.open({ title: "b" }), layer.open({ title: "c" })];
    const id = layer.stack.getQueuedSnapshot()[1]!.id;
    expect(layer.cancelQueued(false, { id })).toBe(true);
    expect(await c).toBe(false);
    expect(layer.cancelQueued(true)).toBe(true);
    expect(await b).toBe(true);
    expect(layer.cancelQueued(true)).toBe(false);
  });
  test("dismiss means what is on screen", async () => {
    const layer = createLayer(ask, serial());
    const [a, b] = [layer.open({ title: "a" }), layer.open({ title: "b" })];
    const later = vi.fn();
    void b.then(later);
    await layer.dismiss(true);
    expect(await a).toBe(true);
    expect(later).not.toHaveBeenCalled();
    expect(layer.stack.getSnapshot()[0]?.payload.title).toBe("b");
  });
  test("a failed load holds the line, or lets the next one in", async () => {
    for (const [onLoadError, shows] of [
      ["block", "a"],
      ["advance", "b"],
    ] as const) {
      const client = new LayerClient({
        defaultStackOptions: {
          default: { scope: { strategy: "serial", onLoadError } },
        },
      });
      const failing = layerOptions<{ title: string }, void>({
        key: ["load"],
        loadFn: () => Promise.reject(new Error("no")),
      });
      const a = createLayer(failing, client).open({ title: "a" });
      void createLayer(ask, client).open({ title: "b" });
      await expect(a).rejects.toThrow("no");
      await wait();
      expect(client.getStack().getSnapshot()[0]?.payload).toEqual({
        title: shows,
      });
    }
  });
  test("the options of a stack count when it is created", () => {
    const client = new LayerClient();
    client.getStack("a");
    expect(
      client.ensureStack("a", { scope: { strategy: "serial" } }).options.scope,
    ).toBeUndefined();
  });
});

describe("load data", () => {
  test("the data is kept for gcTime, by key, and once", async () => {
    const client = new LayerClient({
      defaultStackOptions: { default: { gcTime: 40 } },
    });
    const loadFn = vi.fn(async () => "data");
    const layer = createLayer(
      layerOptions<{ id: number }, void, Error, string>({
        key: ["load"],
        loadFn,
      }),
      client,
    );
    for (const id of [1, 2]) {
      const closed = layer.open({ id });
      await wait();
      expect(layer.current?.state.data).toBe("data");
      await layer.dismiss();
      await closed;
    }
    // Another id, but the same key: nobody has asked the server again.
    expect(loadFn).toHaveBeenCalledTimes(1);
    await wait(60);
    void layer.open({ id: 3 });
    expect(loadFn).toHaveBeenCalledTimes(2);
  });
  test("closing stops the load, and the caller gets the answer", async () => {
    let signal!: AbortSignal;
    const layer = createLayer(
      layerOptions<undefined, string | undefined>({
        key: ["load"],
        loadFn: (context) => {
          signal = context.signal;
          return new Promise(() => {});
        },
      }),
      new LayerClient(),
    );
    const answer = layer.open(undefined);
    await layer.dismiss(undefined!);
    expect(signal.aborted).toBe(true);
    expect(await answer).toBeUndefined();
  });
  test("a failed load rejects open and stays; upsert loads again", async () => {
    let fails = true;
    const layer = createLayer(
      layerOptions<undefined, string, Error, number>({
        key: ["load"],
        loadFn: async () => {
          if (fails) throw new Error("offline");
          return 1;
        },
      }),
      new LayerClient(),
    );
    await expect(layer.open(undefined)).rejects.toThrow("offline");
    expect(layer.current?.state.phase).toBe("error");
    fails = false;
    const again = layer.upsert(undefined);
    expect(layer.current?.state.phase).toBe("pending");
    await wait();
    expect(layer.current?.state.data).toBe(1);
    await layer.dismiss("done");
    expect(await again).toBe("done");
  });
});

describe("close everything", () => {
  const three = (client: LayerClient) =>
    ["a", "b", "c"].map((title) =>
      createLayer({ ...ask, key: [title] }, client).open({ title }),
    );
  const left = (client: LayerClient) =>
    client
      .getStack()
      .getSnapshot()
      .map(({ key }) => key[0]);
  const no = (client: LayerClient, title: string) =>
    client
      .getStack()
      .find([title])!
      .addBlocker(() => false);

  test("the three modes", async () => {
    for (const [mode, stay] of [
      ["skipBlocked", ["b"]],
      ["stopAtBlocked", ["b", "c"]],
      ["force", []],
    ] as const) {
      const client = new LayerClient();
      void three(client);
      no(client, "b");
      await client.dismissAll("default", false, { mode });
      expect(left(client)).toEqual(stay);
    }
  });
  test("cancelAll rejects everyone, blockers or not", async () => {
    const client = new LayerClient();
    const all = three(client);
    no(client, "a");
    void client.cancelAll();
    const reasons = await Promise.all(
      all.map((one) =>
        one.catch((error: unknown) =>
          isLayerCancelledError(error) ? error.reason : error,
        ),
      ),
    );
    expect(reasons).toEqual(["cancelAll", "cancelAll", "cancelAll"]);
    expect(left(client)).toEqual([]);
  });
  test("every stack is a loop over the ids", async () => {
    const client = new LayerClient();
    void client.open({ stack: "x", key: ["x"], payload: 1 });
    void client.open({ stack: "y", key: ["y"], payload: 1 });
    await Promise.all(client.getStackIds().map((id) => client.dismissAll(id)));
    expect(client.getStack("x").getSnapshot()).toEqual([]);
    expect(client.getStack("y").getSnapshot()).toEqual([]);
  });
});

describe("one inside another", () => {
  test("the parent takes its children along, at any depth", async () => {
    const client = new LayerClient();
    const parent = createLayer(ask, client);
    void parent.open({ title: "parent" });
    const stack = client.getStack();
    const group = createLayerGroup(client, {
      stackId: stack.id,
      layerId: parent.current!.id,
    });
    const child = group.open<{ title: string }, boolean>({
      key: ["child"],
      payload: { title: "child" },
    });
    const layer = client.getStack(group.stackId).getSnapshot()[0]!;
    const deeper = createLayerGroup(client, {
      stackId: group.stackId,
      layerId: layer.id,
    }).open<number, boolean>({ key: ["grandchild"], payload: 1 });
    const why = (error: unknown) =>
      isLayerCancelledError(error) ? error.reason : error;
    void parent.dismiss(true);
    expect(await child.catch(why)).toBe("parentDismiss");
    expect(await deeper.catch(why)).toBe("parentDismiss");
  });
});

describe("check the input", () => {
  test("a schema that is a function, as in ArkType, checks too", async () => {
    const schema = Object.assign((input: unknown) => input, {
      "~standard": {
        version: 1 as const,
        vendor: "arktype",
        validate: () => ({ issues: [{ message: "an id is needed" }] }),
      },
    });
    const client = new LayerClient();
    const error = await client
      .open({ key: ["a"], payload: {}, validate: schema })
      .catch((reason: unknown) => reason);
    expect(isPayloadValidationError(error)).toBe(true);
    expect(client.getStack().getSnapshot()).toHaveLength(0);
  });
  test("an async function is refused", async () => {
    const client = new LayerClient();
    await expect(
      client.open({
        key: ["a"],
        payload: 1,
        validate: async (input: unknown) => input,
      }),
    ).rejects.toThrow("Async payload validation is not supported");
    expect(client.getStack().getSnapshot()).toHaveLength(0);
  });
  const Payment = z.object({
    amount: z.string().transform(Number).pipe(z.number().positive()),
  });
  const pay = {
    ...layerOptions<z.output<typeof Payment>, boolean>({ key: ["pay"] }),
    validate: Payment,
  };

  test("the payload is what the schema returns", () => {
    const layer = createLayer(pay, new LayerClient());
    void layer.open({ amount: "12" });
    expect(layer.current?.state.payload).toEqual({ amount: 12 });
  });
  test("what doesn't fit rejects, and nothing appears", async () => {
    const layer = createLayer(pay, new LayerClient());
    const error: unknown = await layer
      .open({ amount: "-1" })
      .catch((reason: unknown) => reason);
    expect(isPayloadValidationError(error) && error.issues[0]?.path).toEqual([
      "amount",
    ]);
    expect(layer.stack.getSnapshot()).toEqual([]);
  });
  test("a function can check, too", async () => {
    const layer = createLayer(
      layerOptions<{ id: string }, void>({
        key: ["own"],
        validate: (input) => {
          const { id } = input as { id: string };
          if (!id) throw new Error("An id is needed");
          return { id };
        },
      }),
      new LayerClient(),
    );
    await expect(layer.open({ id: "" })).rejects.toThrow("An id is needed");
  });
  test("a schema that waits isn't supported", async () => {
    const layer = createLayer(
      layerOptions({
        key: ["async"],
        validate: z.string().refine(async () => true),
      }),
      new LayerClient(),
    );
    await expect(layer.open("x")).rejects.toThrow(/async/iu);
  });
});

describe("errors", () => {
  test("a key with something else than JSON throws at once", () => {
    const client = new LayerClient();
    for (const key of [[undefined], [new Date()], [Number.NaN], [() => 1]]) {
      let error: unknown;
      try {
        void client.open({ key, payload: 1 });
      } catch (reason) {
        error = reason;
      }
      expect(isLayerKeyError(error)).toBe(true);
    }
  });
});

describe("the life of a layer", () => {
  test("phase and transition, from open to gone", async () => {
    const client = new LayerClient();
    const seen: string[] = [];
    client.getStack().subscribe(() => {
      const [state] = client.getStack().getSnapshot();
      seen.push(state ? `${state.phase} ${state.transition}` : "gone");
    });
    const layer = createLayer(
      layerOptions<undefined, boolean, Error, number>({
        key: ["life"],
        enteringDelay: 10,
        exitingDelay: 10,
        loadFn: async () => {
          await wait(20);
          return 1;
        },
      }),
      client,
    );
    const answer = layer.open(undefined);
    await wait(40);
    void layer.dismiss(true);
    expect(await answer).toBe(true);
    // The answer is there, and the layer is still on its way out.
    expect(client.getStack().getSnapshot()).toHaveLength(1);
    await wait(20);
    expect([...new Set(seen)]).toEqual([
      "pending entering",
      "pending settled",
      "active settled",
      "dismissed exiting",
      "gone",
    ]);
  });
  test("who listens hears of several changes once, with batch", async () => {
    const { notifyManager } = await import("@stainless-code/react-layers");
    const client = new LayerClient();
    const heard = vi.fn();
    client.getStack().subscribe(heard);
    notifyManager.batch(() => {
      void client.open({ key: ["a"], payload: 1 });
      void client.open({ key: ["b"], payload: 1 });
    });
    expect(heard).toHaveBeenCalledTimes(1);
  });
});

describe("when something goes wrong", () => {
  test("the console names a stack that nothing draws, and the others", async () => {
    vi.useFakeTimers();
    // It comes only in a page, never on a server.
    vi.stubGlobal("document", {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const client = new LayerClient();
    const stop = client.getStack("toasts").subscribe(() => {});
    void client.open({ stack: "toats", key: ["toast"], payload: 1 });
    await vi.advanceTimersByTimeAsync(1100);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.join(" ")).toMatch(
      /^\[layers\] Nothing shows the stack "toats".*"toasts"/su,
    );
    stop();
    warn.mockRestore();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });
});
