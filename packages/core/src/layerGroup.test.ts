import { describe, expect, it } from "bun:test";

import { isLayerCancelledError, LayerCancelledError } from "./errors";
import { LayerClient } from "./layerClient";
import { childStackId, createLayerGroup } from "./layerGroup";
import { LayerStack } from "./layerStack";

describe("childStackId", () => {
  it("derives a collision-free id with default name", () => {
    expect(childStackId({ stackId: "drawer", layerId: "L0#1" })).toBe(
      "drawer~L0#1~group",
    );
  });

  it("uses a custom name segment for sibling groups", () => {
    expect(
      childStackId({ stackId: "drawer", layerId: "L0#1" }, "actions"),
    ).toBe("drawer~L0#1~actions");
  });
});

describe("createLayerGroup — cascade", () => {
  it("drains the child stack when the parent layer is dismissed", async () => {
    const client = new LayerClient();
    const parentPending = client.open({
      key: ["parent"],
      payload: { title: "Parent" },
      stack: "drawer",
    });
    const drawer = client.getStack("drawer") as unknown as LayerStack<
      { title: string },
      boolean
    >;
    const parentLayer = drawer.find(["parent"])!;
    const parent = { stackId: drawer.id, layerId: parentLayer.id };

    const group = createLayerGroup(client, parent);
    const childPending = group.open({
      key: ["child"],
      payload: { label: "Child" },
    });
    const childStack = client.getStack(group.stackId);
    expect(childStack.getSnapshot()).toHaveLength(1);

    await drawer.dismiss(parentLayer, false);
    expect(childStack.getSnapshot()).toHaveLength(0);
    let childError: unknown;
    try {
      await childPending;
    } catch (error) {
      childError = error;
    }
    expect(childError).toBeInstanceOf(LayerCancelledError);
    expect(isLayerCancelledError(childError)).toBe(true);
    if (isLayerCancelledError(childError)) {
      expect(childError.reason).toBe("parentDismiss");
    }
    void parentPending;
  });
});

describe("createLayerGroup — closed while entering", () => {
  it("the parent stays exiting; the child goes at once with its timer", async () => {
    const client = new LayerClient();
    const drawer = client.getStack("drawer");
    const delays = { enteringDelay: 15, exitingDelay: 200 };
    const parent = drawer.open({ key: ["parent"], payload: 0, ...delays });
    const group = createLayerGroup(client, {
      stackId: drawer.id,
      layerId: parent.id,
    });
    const stack = client.getStack(group.stackId);
    const child = stack.open({ key: ["child"], payload: 0, ...delays });

    await drawer.dismiss(parent, undefined);
    expect(stack.getSnapshot()).toHaveLength(0);
    expect(child.enterTimer).toBeUndefined();
    await expect(child.promise.promise).rejects.toThrow(LayerCancelledError);
    await new Promise<void>((r) => setTimeout(r, 30));
    expect(drawer.getSnapshot()[0]?.transition).toBe("exiting");
    drawer.settle(parent);
    expect(drawer.getSnapshot()).toHaveLength(0);
  });
});

describe("createLayerGroup — nesting", () => {
  it("drains grandchild stacks when the top parent is dismissed", async () => {
    const client = new LayerClient();
    client.open({
      key: ["parent"],
      payload: { title: "Parent" },
      stack: "drawer",
    });
    const drawer = client.getStack("drawer") as unknown as LayerStack<
      { title: string },
      boolean
    >;
    const parentLayer = drawer.find(["parent"])!;
    const parent = { stackId: drawer.id, layerId: parentLayer.id };

    const group = createLayerGroup(client, parent);
    const childPending = group.open({
      key: ["child"],
      payload: { label: "Child" },
    });
    const childStack = client.getStack(group.stackId);
    const childLayer = childStack.find(["child"])!;
    const childParent = { stackId: group.stackId, layerId: childLayer.id };

    const grandchildGroup = createLayerGroup(client, childParent);
    const grandchildPending = grandchildGroup.open({
      key: ["grandchild"],
      payload: { label: "Grandchild" },
    });
    const grandchildStack = client.getStack(grandchildGroup.stackId);
    expect(childStack.getSnapshot()).toHaveLength(1);
    expect(grandchildStack.getSnapshot()).toHaveLength(1);

    await drawer.dismiss(parentLayer, false);
    expect(childStack.getSnapshot()).toHaveLength(0);
    expect(grandchildStack.getSnapshot()).toHaveLength(0);
    await expect(childPending).rejects.toMatchObject({
      name: "LayerCancelledError",
      reason: "parentDismiss",
    });
    await expect(grandchildPending).rejects.toMatchObject({
      name: "LayerCancelledError",
      reason: "parentDismiss",
    });
  });
});

describe("createLayerGroup — dispose", () => {
  it("adapter-style dispose + cancelAll rejects with groupDispose", async () => {
    const client = new LayerClient();
    client.open({
      key: ["parent"],
      payload: { title: "Parent" },
      stack: "drawer",
    });
    const drawer = client.getStack("drawer") as unknown as LayerStack<
      { title: string },
      boolean
    >;
    const parentLayer = drawer.find(["parent"])!;
    const parent = { stackId: drawer.id, layerId: parentLayer.id };

    const group = createLayerGroup(client, parent);
    const childPending = group.open({
      key: ["child"],
      payload: { label: "Child" },
    });
    expect(client.getStack(group.stackId).getSnapshot()).toHaveLength(1);

    group.dispose();
    await client.cancelAll(group.stackId, { reason: "groupDispose" });
    await expect(childPending).rejects.toMatchObject({
      name: "LayerCancelledError",
      reason: "groupDispose",
    });
    expect(client.getStack(group.stackId).getSnapshot()).toHaveLength(0);
  });

  it("does not drain the child stack after dispose unbinds the parent", async () => {
    const client = new LayerClient();
    client.open({
      key: ["parent"],
      payload: { title: "Parent" },
      stack: "drawer",
    });
    const drawer = client.getStack("drawer") as unknown as LayerStack<
      { title: string },
      boolean
    >;
    const parentLayer = drawer.find(["parent"])!;
    const parent = { stackId: drawer.id, layerId: parentLayer.id };

    const group = createLayerGroup(client, parent);
    const childPending = group.open({
      key: ["child"],
      payload: { label: "Child" },
    });
    const childStack = client.getStack(group.stackId);
    expect(childStack.getSnapshot()).toHaveLength(1);

    group.dispose();
    drawer.dismiss(parentLayer, false);
    expect(childStack.getSnapshot()).toHaveLength(1);
    void childPending;
  });
});

describe("createLayerGroup — waiting layers", () => {
  it("a parent that goes takes waiting children along", async () => {
    for (const parentWaits of [false, true]) {
      const client = new LayerClient();
      const drawer = client.ensureStack("drawer", {
        scope: { strategy: "serial" },
      });
      if (parentWaits) drawer.open({ key: ["first"], payload: {} });
      const parent = drawer.open({ key: ["parent"], payload: {} });
      const owner = { stackId: drawer.id, layerId: parent.id };
      const childStack = client.ensureStack(childStackId(owner), {
        scope: { strategy: "serial" },
      });
      const group = createLayerGroup(client, owner);
      const children = ["a", "b", "c"].map((key) =>
        group.open({ key: [key], payload: {} }).catch((e: unknown) => e),
      );
      const middle = childStack.getQueuedSnapshot()[0]!;
      expect(
        childStack.cancelQueued(middle.key, undefined, { id: middle.id }),
      ).toBe(true);

      await drawer.dismiss(parent, undefined);
      expect(drawer.getQueuedSnapshot()).toHaveLength(0);
      expect(childStack.getSnapshot()).toHaveLength(0);
      expect(childStack.getQueuedSnapshot()).toHaveLength(0);
      const [a, b, c] = await Promise.all(children);
      expect(isLayerCancelledError(a)).toBe(true);
      expect(b).toBeUndefined();
      expect(isLayerCancelledError(c)).toBe(true);
    }
  });
});

describe("a group whose parent has gone", () => {
  function setup(exitingDelay = 0) {
    const client = new LayerClient();
    void client.open({ key: ["p"], payload: 1, stack: "p", exitingDelay });
    const parents = client.getStack("p");
    const layer = parents.getLayer(parents.getSnapshot()[0]!.id)!;
    const group = createLayerGroup(client, {
      stackId: "p",
      layerId: layer.id,
    });
    return { client, parents, layer, group };
  }

  it("ends a late open like a child whose parent goes", async () => {
    for (const exitingDelay of [0, 50])
      for (const leave of ["dismiss", "cancelAll"] as const) {
        const { client, parents, layer, group } = setup(exitingDelay);
        if (leave === "dismiss") await parents.dismiss(layer, undefined);
        else await parents.cancelAll();
        const options = { key: ["c"], payload: 1 };
        for (const open of [
          () => group.open(options),
          () => client.open({ ...options, stack: group.stackId }),
        ]) {
          const error = await open().catch((reason: unknown) => reason);
          expect(isLayerCancelledError(error)).toBe(true);
          expect((error as LayerCancelledError).reason).toBe("parentDismiss");
        }
        const children = client.getStack(group.stackId);
        expect(children.getSnapshot()).toEqual([]);
        expect(children.getQueuedSnapshot()).toEqual([]);
      }
  });

  it("also in a group whose owner has unmounted first", async () => {
    const { client, parents, layer, group } = setup();
    group.dispose();
    await parents.dismiss(layer, undefined);
    const error = await client
      .open({ key: ["c"], payload: 1, stack: group.stackId })
      .catch((reason: unknown) => reason);
    expect(isLayerCancelledError(error)).toBe(true);
  });

  it("also if its owner mounts again afterwards", async () => {
    const { client, parents, layer } = setup();
    await parents.dismiss(layer, undefined);
    const again = createLayerGroup(client, {
      stackId: "p",
      layerId: layer.id,
    });
    const error = await again
      .open({ key: ["c"], payload: 1 })
      .catch((reason: unknown) => reason);
    expect(isLayerCancelledError(error)).toBe(true);
  });

  it("the parent doesn't stay in memory", async () => {
    const client = new LayerClient();
    const parents = client.getStack("p");
    const payloads: Array<WeakRef<object>> = [];
    for (let i = 0; i < 50; i++) {
      const payload = { i };
      payloads.push(new WeakRef(payload));
      void client.open({ key: ["p"], payload, stack: "p" });
      const layer = parents.getLayer(parents.getSnapshot()[0]!.id)!;
      const group = createLayerGroup(client, {
        stackId: "p",
        layerId: layer.id,
      });
      await parents.dismiss(layer, undefined);
      group.dispose();
    }
    await new Promise((r) => setTimeout(r));
    Bun.gc(true);
    // The engine may keep the last ones a little longer.
    const alive = payloads.filter((ref) => ref.deref()).length;
    expect(alive).toBeLessThan(10);
    expect(client.getStackIds()).toContain("p");
  });

  it("a refused close leaves the group open", async () => {
    const { client, parents, layer, group } = setup();
    layer.addBlocker(() => false);
    await parents.dismiss(layer, undefined);
    void group.open({ key: ["c"], payload: 1 });
    expect(client.getStack(group.stackId).getSnapshot()).toHaveLength(1);
  });

  it("a parent that is no layer of the client changes nothing", () => {
    const client = new LayerClient();
    const group = createLayerGroup(client, { stackId: "x", layerId: "1" });
    void group.open({ key: ["c"], payload: 1 });
    expect(client.getStackIds()).toEqual([group.stackId]);
    expect(client.getStack(group.stackId).getSnapshot()).toHaveLength(1);
  });
});
