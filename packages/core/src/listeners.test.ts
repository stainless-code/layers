import { expect, it, spyOn } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { LayerClient, LayerStack, notifyManager } from "./index";

/** Runs `run`, and returns the errors that went to the console meanwhile. */
async function reported(run: () => Promise<void> | void): Promise<unknown[]> {
  const log = spyOn(console, "error").mockImplementation(() => {});
  try {
    await run();
    return (log.mock.calls as unknown[][]).map(([error]) => error);
  } finally {
    log.mockRestore();
  }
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
  const errors = await reported(async () => {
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
  const errors = await reported(() => {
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
  const errors = await reported(async () => {
    const answer = client.open({ key: ["a"], payload: 1 });
    await client.dismissAll("default");
    await answer;
  });
  expect(seen).toEqual(["default"]);
  expect(errors).toEqual([boom]);
});

it("a page reports the error like any uncaught one", async () => {
  const seen: unknown[] = [];
  const root = globalThis as { document?: unknown };
  root.document = {
    defaultView: { reportError: (error: unknown) => seen.push(error) },
  };
  try {
    expect(await reported(() => notifyManager.batchCalls(throwing)())).toEqual(
      [],
    );
    expect(seen).toEqual([boom]);
  } finally {
    delete root.document;
  }
});

it("a server goes on: the others are called, and the answer arrives", async () => {
  const outdir = mkdtempSync(join(tmpdir(), "layers-"));
  await Bun.build({ entrypoints: [`${import.meta.dir}/index.ts`], outdir });
  const script = `
    import { LayerClient } from "${join(outdir, "index.js")}";
    const client = new LayerClient();
    const stack = client.getStack();
    let calls = 0;
    stack.subscribe(() => { throw new Error("boom"); });
    stack.subscribe(async () => { throw new Error("later"); });
    client.subscribeStacks(async () => { throw new Error("later"); });
    client.getStack("other");
    stack.subscribe(() => calls++);
    const layer = stack.open({ key: ["k"], payload: 1 });
    await stack.dismiss(layer, "yes");
    const answer = await layer.promise.promise;
    await new Promise((r) => setTimeout(r, 20));
    console.log(JSON.stringify({ calls: calls > 1, answer }));
  `;
  for (const command of [
    ["node", "--input-type=module", "-e"],
    [process.execPath, "-e"],
  ]) {
    const { stdout, stderr, exitCode } = Bun.spawnSync([...command, script]);
    expect(stdout.toString().trim()).toBe('{"calls":true,"answer":"yes"}');
    expect(stderr.toString()).toMatch(/^error: boom/im);
    expect(stderr.toString()).toMatch(/^error: later/im);
    expect(exitCode).toBe(0);
  }
  rmSync(outdir, { recursive: true });
});
