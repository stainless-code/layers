import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
  spyOn,
} from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createLayerGroup, LayerClient, createCallContext } from "./index";
import type { LayerStack } from "./index";

describe("the warning when nothing shows a stack", () => {
  let warn: ReturnType<typeof spyOn>;
  const lines = () =>
    (warn.mock.calls as unknown[][]).map(([line]) => String(line));
  const root = globalThis as { document?: unknown };

  beforeEach(() => {
    jest.useFakeTimers();
    warn = spyOn(console, "warn").mockImplementation(() => {});
    root.document = {};
  });
  afterEach(() => {
    jest.useRealTimers();
    warn.mockRestore();
    delete root.document;
  });

  const component = () => null;
  /** What every outlet does for a layer that it draws. */
  const draw = (stack: LayerStack) => {
    for (const state of stack.getSnapshot())
      createCallContext(stack, stack.getLayer(state.id)!, state as never);
  };

  it("names the stack, the layer, and the other stacks in use, once per stack", () => {
    const client = new LayerClient();
    // The button listens to its own stack, and an outlet to a mistyped one.
    client.getStack("confirm").subscribe(() => {});
    client.getStack("confrim").subscribe(() => {});
    client.getStack("unused");
    void client.open({
      key: ["k", 1],
      payload: 1,
      stack: "confirm",
      component,
    });
    jest.advanceTimersByTime(999);
    expect(lines()).toEqual([]);
    jest.advanceTimersByTime(1);
    expect(lines()).toEqual([
      '[layers] Nothing shows the stack "confirm", so nobody can answer the layer ["k",1]. Is an outlet for this stack on the page? Other stacks in use: "confrim". If an outlet comes later, or you draw it yourself without its `call`, ignore this.',
    ]);
    void client.open({ key: ["b"], payload: 1, stack: "confirm", component });
    jest.advanceTimersByTime(5000);
    expect(lines()).toHaveLength(1);

    void client.open({ key: ["c"], payload: 1, stack: "other" });
    jest.advanceTimersByTime(5000);
    expect(lines()).toHaveLength(2);
    expect(lines()[1]).toContain('the stack "other"');
    expect(lines()[1]).toContain("The layer has no `component`");
  });

  it("warns once for two layers at a time, and starts no timer after that", () => {
    const client = new LayerClient();
    for (const key of ["a", "b"])
      void client.open({ key: [key], payload: 1, component });
    jest.advanceTimersByTime(1000);
    expect(lines()).toHaveLength(1);
    void client.open({ key: ["c"], payload: 1, component });
    expect(jest.getTimerCount()).toBe(0);
  });

  it("does not keep a process alive", () => {
    const script = `
      import { LayerClient } from "${import.meta.dir}/index.ts";
      globalThis.document = {};
      const start = Date.now();
      void new LayerClient().open({ key: ["a"], payload: 1 });
      process.on("exit", () => console.log(Date.now() - start < 900));
    `;
    const { stdout } = Bun.spawnSync([process.execPath, "-e", script]);
    expect(stdout.toString().trim()).toBe("true");
  });

  it("says nothing of other stacks if there are none", () => {
    void new LayerClient().open({ key: ["a"], payload: 1, component });
    jest.advanceTimersByTime(1000);
    expect(lines()).toHaveLength(1);
    expect(lines()[0]).not.toContain("Other stacks");
    expect(lines()[0]).not.toContain("no `component`");
  });

  it("is silent if an outlet draws the layer, also one that comes later", () => {
    const client = new LayerClient();
    void client.open({ key: ["a"], payload: 1, component });
    jest.advanceTimersByTime(900);
    draw(client.getStack());
    jest.advanceTimersByTime(5000);
    expect(lines()).toEqual([]);
  });

  it("is silent about a layer that has left, and does not keep its timer", async () => {
    const client = new LayerClient();
    void client.open({ key: ["a"], payload: 1, component });
    await client.dismissAll("default");
    void client.open({ key: ["b"], payload: 1, component }).catch(() => {});
    await client.cancelAll("default");
    await Promise.resolve();
    expect(jest.getTimerCount()).toBe(0);
    jest.advanceTimersByTime(5000);
    expect(lines()).toEqual([]);
  });

  it("counts a queued layer from the moment it is mounted", async () => {
    const client = new LayerClient();
    const stack = client.ensureStack("s", { scope: { strategy: "serial" } });
    const first = stack.open({ key: ["a"], payload: 1, component });
    void client.open({ key: ["b"], payload: 1, stack: "s", component });
    jest.advanceTimersByTime(500);
    await stack.dismiss(first, undefined);
    await Promise.resolve();
    jest.advanceTimersByTime(999);
    expect(lines()).toEqual([]);
    jest.advanceTimersByTime(1);
    expect(lines()).toHaveLength(1);
    expect(lines()[0]).toContain('["b"]');
  });

  it("is silent if an outlet draws only some of the layers", () => {
    const client = new LayerClient();
    for (const key of ["a", "b", "c"])
      void client.open({ key: [key], payload: 1, component });
    const stack = client.getStack();
    const [state] = stack.getSnapshot();
    createCallContext(stack, stack.getLayer(state!.id)!, state as never);
    void client.open({ key: ["d"], payload: 1, component });
    jest.advanceTimersByTime(5000);
    expect(lines()).toEqual([]);
  });

  it("is silent if the outlet brings its own copy of the core", async () => {
    const outdir = mkdtempSync(join(tmpdir(), "layers-"));
    await Bun.build({ entrypoints: [`${import.meta.dir}/index.ts`], outdir });
    const copy = (await import(join(outdir, "index.js"))) as {
      createCallContext: typeof createCallContext;
    };
    expect(copy.createCallContext).not.toBe(createCallContext);
    const client = new LayerClient();
    void client.open({ key: ["a"], payload: 1, component });
    const stack = client.getStack();
    const [state] = stack.getSnapshot();
    copy.createCallContext(stack, stack.getLayer(state!.id)!, state as never);
    jest.advanceTimersByTime(5000);
    expect(lines()).toEqual([]);
    rmSync(outdir, { recursive: true });
  });

  it("holds for the stack of a group too", () => {
    const client = new LayerClient();
    void client.open({ key: ["p"], payload: 1, component });
    const parents = client.getStack();
    draw(parents);
    const group = createLayerGroup(client, {
      stackId: "default",
      layerId: parents.getSnapshot()[0]!.id,
    });
    void group.open({ key: ["c"], payload: 1, component });
    jest.advanceTimersByTime(1000);
    expect(lines()).toHaveLength(1);
    expect(lines()[0]).toContain(group.stackId);
  });

  it("does nothing on a server, and nothing in production", () => {
    delete root.document;
    void new LayerClient().open({ key: ["a"], payload: 1 });
    expect(jest.getTimerCount()).toBe(0);
    root.document = {};
    const env = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    try {
      void new LayerClient().open({ key: ["a"], payload: 1 });
      expect(jest.getTimerCount()).toBe(0);
    } finally {
      process.env.NODE_ENV = env;
    }
  });

  it("opens where there is no `process`, as in a page without a bundler", () => {
    const { process } = globalThis;
    Reflect.deleteProperty(globalThis, "process");
    try {
      const client = new LayerClient();
      void client.open({ key: ["a"], payload: 1 });
      draw(client.getStack());
      expect(client.getStack().getSnapshot()).toHaveLength(1);
    } finally {
      globalThis.process = process;
    }
  });
});
