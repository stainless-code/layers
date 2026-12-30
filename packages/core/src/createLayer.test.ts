import { describe, expect, it } from "bun:test";

import { createLayer } from "./createLayer";
import { LayerKeyError } from "./errors";
import { LayerClient } from "./layerClient";
import { layerOptions } from "./layerOptions";
import { LayerStack } from "./layerStack";
import type { StandardSchemaV1 } from "./standardSchema";
import { validatePayload } from "./validators";

describe("createLayer — control surface", () => {
  it("throws for a key that is not JSON-safe before anything opens", () => {
    expect(() =>
      createLayer(layerOptions({ key: [undefined] }), new LayerClient()),
    ).toThrow(LayerKeyError);
  });

  it("open binds current; current is null after dismiss", async () => {
    const client = new LayerClient();
    const confirm = layerOptions<{ title: string }, boolean>({
      key: ["confirm", "remove"],
    });
    const handle = createLayer(confirm, client);

    expect(handle.current).toBeNull();
    const pending = handle.open({ title: "Remove?" });
    expect(handle.current).not.toBeNull();
    expect(handle.current?.state.payload.title).toBe("Remove?");

    await handle.dismiss(true);
    expect(await pending).toBe(true);
    expect(handle.current).toBeNull();
  });

  it("dismiss targets topmost same-key layer by default", async () => {
    const client = new LayerClient();
    const opts = layerOptions<{ n: number }, boolean>({ key: ["dup"] });
    const handle = createLayer(opts, client);
    const stack = handle.stack;

    void handle.open({ n: 1 });
    const secondPending = handle.open({ n: 2 });
    const second = stack.find(["dup"])!;
    expect(second.state.payload.n).toBe(2);

    await handle.dismiss(false);
    expect(await secondPending).toBe(false);
    expect(stack.getSnapshot()).toHaveLength(1);
    expect(stack.getSnapshot()[0]?.payload.n).toBe(1);
  });

  it("dismiss by id targets the exact instance", async () => {
    const client = new LayerClient();
    const opts = layerOptions<{ n: number }, boolean>({ key: ["dup"] });
    const handle = createLayer(opts, client);

    const firstPending = handle.open({ n: 1 });
    void handle.open({ n: 2 });
    const first = handle.stack.getSnapshot()[0]!;
    const firstId = first.id;

    await handle.dismiss(true, { id: firstId });
    expect(await firstPending).toBe(true);
    expect(handle.stack.getSnapshot()).toHaveLength(1);
    expect(handle.stack.getSnapshot()[0]?.payload.n).toBe(2);
  });

  it("update patches the topmost layer by default", () => {
    const client = new LayerClient();
    const opts = layerOptions<{ msg: string }, void>({ key: ["toast"] });
    const handle = createLayer(opts, client);

    void handle.open({ msg: "a" });
    void handle.open({ msg: "b" });
    handle.update({ msg: "c" });
    expect(handle.stack.find(["toast"])?.state.payload.msg).toBe("c");
  });

  it("update by id patches the exact instance", () => {
    const client = new LayerClient();
    const opts = layerOptions<{ msg: string }, void>({ key: ["toast"] });
    const handle = createLayer(opts, client);

    void handle.open({ msg: "a" });
    void handle.open({ msg: "b" });
    const firstId = handle.stack.getSnapshot()[0]!.id;
    handle.update({ msg: "x" }, { id: firstId });
    expect(handle.stack.getSnapshot()[0]?.payload.msg).toBe("x");
    expect(handle.stack.getSnapshot()[1]?.payload.msg).toBe("b");
  });

  it("upsert merges into the topmost same-key layer", () => {
    const client = new LayerClient();
    const opts = layerOptions<{ msg: string }, void>({ key: ["toast"] });
    const handle = createLayer(opts, client);

    void handle.open({ msg: "a" });
    void handle.open({ msg: "b" });
    void handle.upsert({ msg: "c" });
    const snap = handle.stack.getSnapshot();
    expect(snap).toHaveLength(2);
    expect(handle.stack.find(["toast"])?.state.payload.msg).toBe("c");
    expect(snap[0]?.payload.msg).toBe("a");
  });

  it("dismiss and update without id skip a leaving same-key layer", async () => {
    const client = new LayerClient();
    const opts = layerOptions<{ n: number }, boolean>({
      key: ["dup"],
      exitingDelay: 50,
    });
    const handle = createLayer(opts, client);

    const firstPending = handle.open({ n: 1 });
    void handle.open({ n: 2 });
    await handle.dismiss(true);
    handle.update({ n: 9 });
    expect(handle.stack.getSnapshot().map((l) => l.payload.n)).toEqual([9, 2]);

    await handle.dismiss(false);
    expect(handle.stack.getSnapshot().map((l) => l.phase)).toEqual([
      "dismissed",
      "dismissed",
    ]);
    expect(await firstPending).toBe(false);
  });

  it("dismiss and update do nothing when only a leaving layer has the key", async () => {
    const client = new LayerClient();
    const opts = layerOptions<{ n: number }, boolean>({
      key: ["dup"],
      exitingDelay: 50,
    });
    const handle = createLayer(opts, client);
    const pending = handle.open({ n: 1 });
    const id = handle.current!.id;
    expect(await handle.dismiss(true)).toBe(true);

    handle.update({ n: 2 });
    handle.update({ n: 3 }, { id });
    expect(handle.stack.getSnapshot()[0]?.payload.n).toBe(1);
    expect(await handle.dismiss(false)).toBe(false);
    expect(await handle.dismiss(false, { id, force: true })).toBe(false);
    expect(handle.stack.find(["dup"])?.id).toBe(id);
    expect(await pending).toBe(true);
  });

  it("no-op dismiss returns false when no target", async () => {
    const client = new LayerClient();
    const handle = createLayer(
      layerOptions<{ title: string }, boolean>({ key: ["confirm"] }),
      client,
    );
    expect(await handle.dismiss(true)).toBe(false);
  });

  it("void payload layers accept open() with no args", async () => {
    const client = new LayerClient();
    const handle = createLayer(
      layerOptions<void, boolean>({ key: ["void"] }),
      client,
    );
    const pending = handle.open();
    await handle.dismiss(true);
    expect(await pending).toBe(true);
  });

  it("dismiss() omits response for void R", async () => {
    const client = new LayerClient();
    const handle = createLayer(
      layerOptions<{ n: number }, void>({ key: ["void-r"] }),
      client,
    );
    const pending = handle.open({ n: 1 });
    await expect(handle.dismiss()).resolves.toBe(true);
    await expect(pending).resolves.toBe(undefined);
  });
});

describe("createLayer — dismiss while waiting", () => {
  function setup() {
    const client = new LayerClient();
    client.ensureStack("s", { scope: { strategy: "serial" } });
    const handle = createLayer(
      layerOptions<{ n: number }, string>({
        stack: "s",
        key: ["w"],
        exitingDelay: 50,
      }),
      client,
    );
    const other = createLayer(
      layerOptions<void, void>({ stack: "s", key: ["other"] }),
      client,
    );
    const waiting = () =>
      handle.stack.getQueuedSnapshot().map((l) => l.payload.n);
    return { handle, other, waiting };
  }

  it("dismiss by id takes exactly that waiting layer", async () => {
    const { handle, other, waiting } = setup();
    void other.open();
    const first = handle.open({ n: 1 });
    void handle.open({ n: 2 });
    const { id } = handle.stack.getQueuedSnapshot()[0]!;
    expect(await other.dismiss(undefined, { id })).toBe(false);
    expect(await handle.dismiss("x", { id })).toBe(true);
    expect(await first).toBe("x");
    expect(waiting()).toEqual([2]);
  });

  it("dismiss by key never answers a waiting layer", async () => {
    const { handle, other, waiting } = setup();
    void other.open();
    const answer = handle.open({ n: 1 });
    expect(await handle.dismiss("x")).toBe(false);
    expect(await handle.dismiss("x", { force: true })).toBe(false);
    expect(waiting()).toEqual([1]);

    await other.dismiss();
    expect(await handle.dismiss("y")).toBe(true);
    expect(await answer).toBe("y");
  });

  it("cancelQueued with an id that is undefined leaves the other caller's layer", () => {
    const { handle, other, waiting } = setup();
    void other.open();
    void handle.stack.open({ key: ["w"], payload: { n: 1 } });
    void handle.open({ n: 2 });
    const id = handle.current?.id;
    expect(handle.cancelQueued("NO", { id })).toBe(false);
    expect(waiting()).toEqual([1, 2]);
  });

  it("an id that is undefined names no layer: dismiss and update do nothing", async () => {
    const { handle, waiting } = setup();
    void handle.open({ n: 1 });
    void handle.open({ n: 2 });
    expect(handle.current).toBeNull();
    const id = handle.current?.id;
    expect(await handle.dismiss("x", { id })).toBe(false);
    expect(await handle.dismiss("x", { id, force: true })).toBe(false);
    handle.update({ n: 9 }, { id });
    expect(handle.stack.getSnapshot().map((l) => l.payload.n)).toEqual([1]);
    expect(handle.stack.getSnapshot()[0]?.phase).toBe("active");
    expect(waiting()).toEqual([2]);

    handle.update({ n: 3 }, {});
    expect(handle.stack.getSnapshot()[0]?.payload.n).toBe(3);
    expect(await handle.dismiss("y", { force: true })).toBe(true);
  });

  it("a double dismiss by key leaves the next layer with that key unanswered", async () => {
    for (const exitingDelay of [0, 50]) {
      const client = new LayerClient();
      client.ensureStack("s", { scope: { strategy: "serial" } });
      const confirm = createLayer(
        layerOptions<{ n: number }, boolean>({
          stack: "s",
          key: ["confirm"],
          exitingDelay,
        }),
        client,
      );
      const first = confirm.open({ n: 1 });
      const second = confirm.stack.open({
        key: ["confirm"],
        payload: { n: 2 },
      });
      await Promise.all([confirm.dismiss(true), confirm.dismiss(true)]);
      expect(await first).toBe(true);
      if (exitingDelay) {
        expect(await confirm.dismiss(true)).toBe(false);
        expect(second.state.phase).toBe("queued");
        confirm.stack.settle(confirm.stack.find(["confirm"])!);
      }
      expect(second.state.phase).toBe("active");
      expect(second.promise.settled).toBe(false);
    }
  });
});

describe("createLayer — update while waiting", () => {
  function setup() {
    const client = new LayerClient();
    client.ensureStack("s", { scope: { strategy: "serial" } });
    const handle = createLayer(
      layerOptions<{ n: number; text?: string }, string>({
        stack: "s",
        key: ["w"],
      }),
      client,
    );
    const other = createLayer(
      layerOptions<{ n: number }, void>({ stack: "s", key: ["other"] }),
      client,
    );
    const mounted = () => handle.stack.getSnapshot().map((l) => l.payload);
    const waiting = () =>
      handle.stack.getQueuedSnapshot().map((l) => l.payload);
    return { client, handle, other, mounted, waiting };
  }

  it("patches the waiting layer by key and by id, and it mounts with that", async () => {
    const { handle, other, mounted, waiting } = setup();
    void other.open({ n: 0 });
    void handle.open({ n: 1, text: "kept" });
    const { id } = handle.stack.getQueuedSnapshot()[0]!;
    handle.update({ n: 2 });
    expect(waiting()).toEqual([{ n: 2, text: "kept" }]);
    handle.update({ n: 3 }, { id });
    expect(waiting()).toEqual([{ n: 3, text: "kept" }]);
    expect(mounted()).toEqual([{ n: 0 }]);

    await other.dismiss();
    expect(mounted()).toEqual([{ n: 3, text: "kept" }]);
  });

  it("several waiting: the key means the newest, as for upsert; an id means that one", () => {
    const { handle, other, waiting } = setup();
    void other.open({ n: 0 });
    for (const n of [1, 2, 3]) void handle.open({ n });
    const ids = handle.stack.getQueuedSnapshot().map((l) => l.id);
    handle.update({ n: 30 });
    expect(waiting()).toEqual([{ n: 1 }, { n: 2 }, { n: 30 }]);
    handle.update({ n: 20 }, { id: ids[1] });
    expect(waiting()).toEqual([{ n: 1 }, { n: 20 }, { n: 30 }]);
    void handle.upsert({ n: 31 });
    expect(waiting()).toEqual([{ n: 1 }, { n: 20 }, { n: 31 }]);
  });

  it("one open and one waiting: the key means the open one", () => {
    const { handle, mounted, waiting } = setup();
    void handle.open({ n: 1 });
    void handle.open({ n: 2 });
    handle.update({ n: 10 });
    expect(mounted()).toEqual([{ n: 10 }]);
    expect(waiting()).toEqual([{ n: 2 }]);
    const { id } = handle.stack.getQueuedSnapshot()[0]!;
    handle.update({ n: 20 }, { id });
    expect(mounted()).toEqual([{ n: 10 }]);
    expect(waiting()).toEqual([{ n: 20 }]);
  });

  it("the key never means a waiting layer while a mounted one has it, also a leaving one", async () => {
    const { client, handle, mounted, waiting } = setup();
    const leaving = createLayer(
      layerOptions<{ n: number }, string>({
        stack: "s",
        key: ["w"],
        exitingDelay: 10_000,
      }),
      client,
    );
    void leaving.open({ n: 1 });
    void handle.open({ n: 2 });
    const dismissed = handle.dismiss("x");
    handle.update({ n: 9 });
    expect(mounted()).toEqual([{ n: 9 }]);
    expect(waiting()).toEqual([{ n: 2 }]);

    await dismissed;
    expect(handle.stack.getSnapshot()[0]?.phase).toBe("dismissed");
    handle.update({ n: 10 });
    expect(mounted()).toEqual([{ n: 9 }]);
    expect(waiting()).toEqual([{ n: 2 }]);

    handle.stack.settle(handle.stack.find(["w"])!);
    handle.update({ n: 11 });
    expect(mounted()).toEqual([{ n: 11 }]);
  });

  it("an id of a layer that is gone, or of another key, changes nothing", () => {
    const { handle, other, mounted, waiting } = setup();
    void other.open({ n: 0 });
    void handle.open({ n: 1 });
    void handle.open({ n: 2 });
    const [gone, left] = handle.stack.getQueuedSnapshot().map((l) => l.id);
    handle.cancelQueued("x", { id: gone });
    handle.update({ n: 9 }, { id: gone });
    other.update({ n: 9 }, { id: left });
    expect(mounted()).toEqual([{ n: 0 }]);
    expect(waiting()).toEqual([{ n: 2 }]);
  });

  it("tells whoever watches the waiting layers", () => {
    const { client, handle, other } = setup();
    void other.open({ n: 0 });
    void handle.open({ n: 1 });
    const before = handle.stack.getQueuedSnapshot();
    const seen: unknown[] = [];
    const events: unknown[] = [];
    handle.stack.subscribe(() => {
      seen.push(handle.stack.getQueuedSnapshot().map((l) => l.payload));
    });
    client.subscribeNotify((e) => {
      events.push([e.action, e.queued.map((l) => l.payload)]);
    });
    handle.update({ n: 2 });
    expect(seen).toEqual([[{ n: 2 }]]);
    expect(events).toEqual([["update", [{ n: 2 }]]]);
    expect(handle.stack.getQueuedSnapshot()).not.toBe(before);
  });
});

describe("createLayer — cancelQueued", () => {
  it("cancelQueued() omits response for void R", async () => {
    const client = new LayerClient({
      defaultStackOptions: {
        default: { scope: { strategy: "serial" } },
      },
    });
    const handleA = createLayer(
      layerOptions<{ n: number }, void>({ key: ["a"] }),
      client,
    );
    const handleB = createLayer(
      layerOptions<{ n: number }, void>({ key: ["b"] }),
      client,
    );
    void handleA.open({ n: 1 });
    const pending = handleB.open({ n: 2 });
    expect(handleB.cancelQueued()).toBe(true);
    await expect(pending).resolves.toBe(undefined);
    await handleA.dismiss();
  });

  it("cancelQueued resolves a queued layer without mounting it", async () => {
    const client = new LayerClient({
      defaultStackOptions: {
        default: { scope: { strategy: "serial" } },
      },
    });
    const optsA = layerOptions<{ n: number }, boolean>({
      key: ["a"],
      stack: "default",
    });
    const optsB = layerOptions<{ n: number }, boolean>({
      key: ["b"],
      stack: "default",
    });
    const handleA = createLayer(optsA, client);
    const handleB = createLayer(optsB, client);

    void handleA.open({ n: 1 });
    const pending = handleB.open({ n: 2 });
    expect(handleB.stack.getQueuedSnapshot()).toHaveLength(1);

    expect(handleB.cancelQueued(false)).toBe(true);
    expect(await pending).toBe(false);
    expect(handleB.stack.getQueuedSnapshot()).toHaveLength(0);
    expect(handleB.stack.getSnapshot()).toHaveLength(1);

    await handleA.dismiss(true);
  });

  it("cancelQueued by id resolves exact queued instance", async () => {
    const client = new LayerClient({
      defaultStackOptions: {
        default: { scope: { strategy: "serial" } },
      },
    });
    const optsA = layerOptions<{ n: number }, boolean>({
      key: ["a"],
      stack: "default",
    });
    const optsK = layerOptions<{ n: number }, boolean>({
      key: ["k"],
      stack: "default",
    });
    const handleA = createLayer(optsA, client);
    const handleK = createLayer(optsK, client);

    void handleA.open({ n: 1 });
    void handleK.open({ n: 2 });
    const pendingC = handleK.open({ n: 3 });
    const cId = handleK.stack.getQueuedSnapshot()[1]?.id;
    expect(handleK.cancelQueued(false, { id: cId })).toBe(true);
    expect(await pendingC).toBe(false);
    expect(handleK.stack.getQueuedSnapshot()).toHaveLength(1);

    await handleA.dismiss(true);
  });

  it("cancelQueued by id returns false for mounted layer", () => {
    const client = new LayerClient({
      defaultStackOptions: {
        default: { scope: { strategy: "serial" } },
      },
    });
    const handle = createLayer(
      layerOptions<{ n: number }, boolean>({
        key: ["a"],
        stack: "default",
      }),
      client,
    );
    void handle.open({ n: 1 });
    expect(handle.cancelQueued(false, { id: handle.current!.id })).toBe(false);
  });

  it("cancelQueued without id cancels FIFO head", async () => {
    const client = new LayerClient({
      defaultStackOptions: {
        default: { scope: { strategy: "serial" } },
      },
    });
    const optsA = layerOptions<{ n: number }, boolean>({
      key: ["a"],
      stack: "default",
    });
    const optsK = layerOptions<{ n: number }, boolean>({
      key: ["k"],
      stack: "default",
    });
    const handleA = createLayer(optsA, client);
    const handleK = createLayer(optsK, client);

    void handleA.open({ n: 1 });
    const pendingB = handleK.open({ n: 2 });
    void handleK.open({ n: 3 });
    expect(handleK.cancelQueued(false)).toBe(true);
    expect(await pendingB).toBe(false);
    expect(handleK.stack.getQueuedSnapshot()).toHaveLength(1);

    await handleA.dismiss(true);
  });

  it("cancelQueued by id returns false for other-key queued id", () => {
    const client = new LayerClient({
      defaultStackOptions: {
        default: { scope: { strategy: "serial" } },
      },
    });
    const handleA = createLayer(
      layerOptions<{ n: number }, boolean>({
        key: ["a"],
        stack: "default",
      }),
      client,
    );
    const handleB = createLayer(
      layerOptions<{ n: number }, boolean>({
        key: ["b"],
        stack: "default",
      }),
      client,
    );
    void handleA.open({ n: 1 });
    void handleB.open({ n: 2 });
    const bId = handleB.stack.getQueuedSnapshot()[0]?.id;
    expect(handleA.cancelQueued(false, { id: bId })).toBe(false);
    expect(handleB.stack.getQueuedSnapshot()).toHaveLength(1);
  });
});

describe("createLayer — validated open", () => {
  it("open runs validate at runtime via stack.open", async () => {
    const idSchema = {
      "~standard": {
        version: 1,
        vendor: "test",
        validate: (v: unknown) => ({
          value: { id: Number((v as { id: string }).id) },
        }),
        types: undefined as unknown as {
          input: { id: string };
          output: { id: number };
        },
      },
    } as StandardSchemaV1<{ id: string }, { id: number }>;

    const client = new LayerClient();
    const handle = createLayer(
      {
        key: ["v"],
        validate: idSchema,
      },
      client,
    );

    void handle.open({ id: "42" });
    expect(handle.current?.state.payload).toEqual({ id: 42 });
    expect(validatePayload(idSchema, { id: "1" })).toEqual({ id: 1 });
    await handle.dismiss(undefined as void);
  });
});

describe("createLayer — escapes", () => {
  it("exposes client, stack, and options", () => {
    const client = new LayerClient();
    const opts = layerOptions<{ title: string }, boolean>({
      key: ["confirm"],
      stack: "modal",
    });
    const handle = createLayer(opts, client);

    expect(handle.client).toBe(client);
    expect(handle.stack).toBe(
      client.getStack("modal") as unknown as LayerStack<
        { title: string },
        boolean
      >,
    );
    expect(handle.options.key).toBe(opts.key);
  });
});
