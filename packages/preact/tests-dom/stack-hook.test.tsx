import type {
  LayerComponentProps,
  LayerOptions,
  StackOptions,
} from "@stainless-code/layers";
import { isPayloadValidationError, LayerClient } from "@stainless-code/layers";
import { createStackHook } from "@stainless-code/preact-layers";
import type { AppLayerProps } from "@stainless-code/preact-layers";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/preact";
import { StrictMode } from "preact/compat";
import { useState } from "preact/hooks";
import { afterEach, describe, expect, it, vi } from "vitest";

/** Collects unhandled rejections; the runner's own listeners are parked meanwhile. */
async function collectUnhandled(run: () => Promise<void>): Promise<unknown[]> {
  const seen: unknown[] = [];
  const collect = (reason: unknown) => void seen.push(reason);
  const parked = process.listeners("unhandledRejection");
  process.removeAllListeners("unhandledRejection");
  process.on("unhandledRejection", collect);
  try {
    await run();
    await new Promise((r) => setTimeout(r, 10));
  } finally {
    process.off("unhandledRejection", collect);
    for (const listener of parked) process.on("unhandledRejection", listener);
  }
  return seen;
}

afterEach(() => {
  cleanup();
});

function ModalDialog({
  call,
  payload,
}: LayerComponentProps<{ title: string }, boolean>) {
  return (
    <div role="dialog" aria-label={payload.title}>
      <h2>{payload.title}</h2>
      <button type="button" onClick={() => call.end(true)}>
        Confirm
      </button>
    </div>
  );
}

const modalLayerOpts = {
  key: ["modal", "settings"],
  component: ModalDialog,
  exitingDelay: 0,
};

describe("Preact adapter — createStackHook", () => {
  it("useAppStack.open binds the stack", async () => {
    const client = new LayerClient();
    const { StackProvider, useAppStack, AppHost } = createStackHook({
      stack: "modal",
    });
    let pending: Promise<boolean> | undefined;

    function Trigger() {
      const { open } = useAppStack();
      return (
        <button
          type="button"
          onClick={() => {
            pending = open({
              ...modalLayerOpts,
              payload: { title: "Settings" },
            });
          }}
        >
          Open
        </button>
      );
    }

    render(
      <StackProvider client={client}>
        <AppHost />
        <Trigger />
      </StackProvider>,
    );

    fireEvent.click(screen.getByText("Open"));

    expect(await screen.findByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Settings")).toBeTruthy();
    expect(client.getStack("modal").getSnapshot()).toHaveLength(1);
    expect(pending).toBeDefined();

    fireEvent.click(screen.getByText("Confirm"));

    await expect(pending!).resolves.toBe(true);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(client.getStack("modal").getSnapshot()).toHaveLength(0);
  });

  it("AppHost applies Host chrome", () => {
    const client = new LayerClient();
    const { StackProvider, AppHost } = createStackHook({
      stack: "modal",
      Host: ({ children }) => <div data-testid="chrome">{children}</div>,
    });

    render(
      <StackProvider client={client}>
        <AppHost />
      </StackProvider>,
    );

    expect(screen.getByTestId("chrome")).toBeTruthy();
  });

  it("AppLayer controlled open/close", async () => {
    const client = new LayerClient();
    const onResolved = vi.fn();
    const { StackProvider, AppHost, AppLayer } = createStackHook({
      stack: "modal",
    });

    const layerOpts = {
      key: ["modal", "settings"],
      component: ModalDialog,
      exitingDelay: 0,
    } satisfies Omit<
      AppLayerProps<{ title: string }, boolean>["options"],
      never
    >;

    function ControlledLayer() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Show
          </button>
          <button type="button" onClick={() => setOpen(false)}>
            Hide
          </button>
          <AppLayer
            options={layerOpts}
            open={open}
            payload={{ title: "Controlled" }}
            onResolved={onResolved}
          />
        </>
      );
    }

    render(
      <StackProvider client={client}>
        <AppHost />
        <ControlledLayer />
      </StackProvider>,
    );

    fireEvent.click(screen.getByText("Show"));

    expect(await screen.findByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Controlled")).toBeTruthy();

    fireEvent.click(screen.getByText("Confirm"));

    await waitFor(() => expect(onResolved).toHaveBeenCalledWith(true));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("AppLayer dismisses when open flips true to false", async () => {
    const client = new LayerClient();
    const { StackProvider, AppHost, AppLayer } = createStackHook({
      stack: "modal",
    });

    const layerOpts = {
      key: ["modal", "dismiss-test"],
      component: ModalDialog,
      exitingDelay: 0,
    };

    function ControlledLayer() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Show
          </button>
          <button type="button" onClick={() => setOpen(false)}>
            Hide
          </button>
          <AppLayer
            options={layerOpts}
            open={open}
            payload={{ title: "Dismiss me" }}
          />
        </>
      );
    }

    render(
      <StackProvider client={client}>
        <AppHost />
        <ControlledLayer />
      </StackProvider>,
    );

    fireEvent.click(screen.getByText("Show"));
    expect(await screen.findByRole("dialog")).toBeTruthy();

    fireEvent.click(screen.getByText("Hide"));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(client.getStack("modal").getSnapshot()).toHaveLength(0);
  });
});

describe("AppLayer — open() rejects", () => {
  function setup(
    options: Partial<LayerOptions<{ title: string }, boolean>>,
    stackOptions?: StackOptions,
  ) {
    const client = new LayerClient();
    client.ensureStack("modal", stackOptions);
    const onResolved = vi.fn();
    const { StackProvider, AppHost, AppLayer } = createStackHook({
      stack: "modal",
    });
    const layerOpts: LayerOptions<{ title: string }, boolean> = {
      key: ["modal", "rejects"],
      component: ModalDialog,
      ...options,
    };
    function ControlledLayer() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Show
          </button>
          <button type="button" onClick={() => setOpen(false)}>
            Hide
          </button>
          <AppLayer
            options={layerOpts}
            open={open}
            payload={{ title: "Controlled" }}
            onResolved={onResolved}
          />
        </>
      );
    }
    render(
      <StackProvider client={client}>
        <AppHost />
        <ControlledLayer />
      </StackProvider>,
    );
    const stack = client.getStack("modal");
    const click = async (name: string) => {
      fireEvent.click(screen.getByText(name));
      await new Promise((r) => setTimeout(r, 0));
    };
    return { client, stack, onResolved, click };
  }

  it("a quick close and reopen keeps control of the new layer", async () => {
    const { stack, onResolved, click } = setup({});
    let release!: () => void;
    const gate = new Promise<boolean>((r) => {
      release = () => r(true);
    });
    stack.addBlocker(() => gate);
    await click("Show");
    await click("Hide");
    await click("Show");
    expect(stack.getSnapshot()).toHaveLength(2);

    release();
    await new Promise((r) => setTimeout(r, 0));
    expect(stack.getSnapshot()).toHaveLength(1);
    expect(onResolved).not.toHaveBeenCalled();
    await click("Hide");
    expect(stack.getSnapshot()).toHaveLength(0);
    expect(onResolved).toHaveBeenCalledTimes(1);
  });

  it("after a failed validation, closing leaves another same-key layer alone", async () => {
    const { client, stack, click } = setup({
      validate: () => {
        throw new Error("invalid");
      },
    });
    expect(await collectUnhandled(() => click("Show"))).toHaveLength(1);
    void client.open({
      stack: "modal",
      key: ["modal", "rejects"],
      payload: { title: "Other" },
      component: ModalDialog,
    });
    await click("Hide");
    expect(stack.getSnapshot()).toHaveLength(1);
  });

  it("after onLoadError advance, closing leaves another same-key layer alone", async () => {
    const error = new Error("load failed");
    const { client, stack, click } = setup(
      { loadFn: () => Promise.reject(error) },
      { scope: { strategy: "serial", onLoadError: "advance" } },
    );
    expect(await collectUnhandled(() => click("Show"))).toEqual([error]);
    expect(stack.getSnapshot()).toHaveLength(0);
    void client.open({
      stack: "modal",
      key: ["modal", "rejects"],
      payload: { title: "Other" },
      component: ModalDialog,
    });
    await click("Hide");
    expect(stack.getSnapshot()).toHaveLength(1);
  });

  it("StrictMode mounts once: with upsert and a blocker, it waits and appears", async () => {
    const client = new LayerClient();
    const stack = client.ensureStack("modal", {
      scope: { strategy: "serial" },
    });
    const first = stack.open({ key: ["first"], payload: 0 });
    const blocker = vi.fn(() => true);
    stack.addBlocker(blocker);
    const onResolved = vi.fn();
    const { StackProvider, AppLayer } = createStackHook({ stack: "modal" });
    render(
      <StrictMode>
        <StackProvider client={client}>
          <AppLayer
            options={{ key: ["t"], upsert: true }}
            open
            payload={1}
            onResolved={onResolved}
          />
        </StackProvider>
      </StrictMode>,
    );
    await new Promise((r) => setTimeout(r, 10));
    expect(stack.getQueuedSnapshot()).toHaveLength(1);
    expect(blocker).not.toHaveBeenCalled();
    await stack.dismiss(first, undefined, { force: true });
    expect(stack.getSnapshot().map((l) => l.key)).toEqual([["t"]]);
    expect(onResolved).not.toHaveBeenCalled();
  });

  it("two show the same layer: it stays until the last one lets go", async () => {
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    for (const first of ["a", "b"] as const) {
      const last = first === "a" ? "b" : "a";
      const client = new LayerClient();
      const stack = client.getStack("modal");
      let dirty = false;
      const blocker = vi.fn(() => !dirty);
      stack.addBlocker(blocker);
      const onResolved = vi.fn();
      const options = { key: ["k"], upsert: true };
      const { StackProvider, AppLayer } = createStackHook({ stack: "modal" });
      const ui = (shows: string[]) => (
        <StackProvider client={client}>
          {["a", "b"].map((id) => (
            <AppLayer
              key={id}
              options={options}
              open={shows.includes(id)}
              payload={id}
              onResolved={(r) => onResolved(id, r)}
            />
          ))}
        </StackProvider>
      );
      const view = render(ui(["a", "b"]));
      await wait(30);
      dirty = true;
      view.rerender(ui([last]));
      await wait(30);
      expect(stack.getSnapshot(), first).toHaveLength(1);
      expect(blocker, first).not.toHaveBeenCalled();
      dirty = false;
      view.rerender(ui([]));
      await wait(30);
      expect(stack.getSnapshot(), first).toHaveLength(0);
      expect(onResolved.mock.calls, first).toEqual([[last, undefined]]);
      view.unmount();
    }
  });

  it("a swap with the same key keeps the new one, whatever the blocker says", async () => {
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    for (const [name, answer] of Object.entries<
      (() => boolean | Promise<boolean>) | undefined
    >({
      none: undefined,
      allows: () => true,
      vetoes: () => false,
      later: () => wait(90).then(() => true),
    })) {
      const client = new LayerClient();
      const stack = client.getStack("modal");
      if (answer) stack.addBlocker(answer);
      const onResolved = vi.fn();
      const { StackProvider, AppLayer } = createStackHook({ stack: "modal" });
      const ui = (id: string) => (
        <StackProvider client={client}>
          <AppLayer
            key={id}
            options={{ key: ["k"], upsert: true }}
            open
            payload={id}
            onResolved={(r) => onResolved(id, r)}
          />
        </StackProvider>
      );
      const view = render(ui("dialog"));
      await wait(50);
      view.rerender(ui("drawer"));
      await wait(120);
      expect(
        stack.getSnapshot().map((l) => l.payload),
        name,
      ).toEqual(["drawer"]);
      onResolved.mockClear();
      const layer = stack.getLayer(stack.getSnapshot()[0]!.id)!;
      await stack.dismiss(layer, "yes" as never, { force: true });
      await wait(0);
      expect(onResolved.mock.calls, name).toEqual([["drawer", "yes"]]);
      view.unmount();
    }
  });

  it("unmounting while it opens leaves no layer behind", async () => {
    const { stack, click } = setup({});
    const stop = stack.subscribe(() => {
      stop();
      cleanup();
    });
    await click("Show");
    await new Promise((r) => setTimeout(r, 50));
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("closing while it waits takes it out of the queue; it opens again", async () => {
    const { client, stack, onResolved, click } = setup(
      { exitingDelay: 50 },
      { scope: { strategy: "serial" } },
    );
    void client.open({ stack: "modal", key: ["first"], payload: 0 });
    await click("Show");
    expect(stack.getQueuedSnapshot()).toHaveLength(1);
    await click("Hide");
    expect(stack.getQueuedSnapshot()).toHaveLength(0);
    expect(onResolved.mock.calls).toEqual([[undefined]]);

    await click("Show");
    expect(stack.getQueuedSnapshot()).toHaveLength(1);
    await stack.dismiss(stack.find(["first"])!, undefined);
    expect(stack.getSnapshot().map((l) => l.key)).toEqual([
      ["modal", "rejects"],
    ]);
  });

  it("unmounting while it waits takes it out of the queue", async () => {
    const { client, stack, click } = setup(
      {},
      { scope: { strategy: "serial" } },
    );
    void client.open({ stack: "modal", key: ["first"], payload: 0 });
    await click("Show");
    cleanup();
    await new Promise((r) => setTimeout(r, 20));
    expect(stack.getQueuedSnapshot()).toHaveLength(0);
    await stack.dismiss(stack.find(["first"])!, undefined);
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("the late answer of an old open does not reach onResolved", async () => {
    const { stack, onResolved, click } = setup({});
    let release!: () => void;
    const gate = new Promise<boolean>((r) => {
      release = () => r(true);
    });
    await click("Show");
    const old = stack.getSnapshot()[0]!.id;
    stack.addBlocker((l) => (l.id === old ? gate : true));
    await click("Hide");
    await click("Show");
    const next = stack.getSnapshot()[1]!.id;
    await stack.dismiss(stack.getLayer(next)!, true as never);
    expect(onResolved.mock.calls).toEqual([[true]]);

    release();
    await new Promise((r) => setTimeout(r, 0));
    expect(stack.getSnapshot()).toHaveLength(0);
    expect(onResolved.mock.calls).toEqual([[true]]);
  });

  it("two on a serial stack, closed or unmounted together: the second never mounts", async () => {
    for (const leave of ["close", "unmount"]) {
      const client = new LayerClient();
      const stack = client.ensureStack("modal", {
        scope: { strategy: "serial" },
      });
      const loadFn = vi.fn(() => 1);
      const tick = () => new Promise((r) => setTimeout(r, 20));
      const { StackProvider, AppLayer } = createStackHook({ stack: "modal" });
      const ui = (open: boolean) => (
        <StackProvider client={client}>
          <AppLayer options={{ key: ["a"], loadFn }} open={open} payload={1} />
          <AppLayer options={{ key: ["b"], loadFn }} open={open} payload={2} />
        </StackProvider>
      );
      const view = render(ui(true));
      await tick();
      expect(stack.getSnapshot()).toHaveLength(1);
      expect(stack.getQueuedSnapshot()).toHaveLength(1);
      loadFn.mockClear();
      if (leave === "close") view.rerender(ui(false));
      else view.unmount();
      await tick();
      expect(loadFn).not.toHaveBeenCalled();
      expect(stack.getSnapshot()).toHaveLength(0);
      expect(stack.getQueuedSnapshot()).toHaveLength(0);
    }
  });

  it("with upsert, reopening while the close is undecided keeps one layer", async () => {
    for (const allow of [false, true]) {
      const { client, stack, onResolved, click } = setup(
        { upsert: true },
        { scope: { strategy: "serial" } },
      );
      void client.open({ stack: "modal", key: ["first"], payload: 0 });
      let decide!: (allow: boolean) => void;
      const gate = new Promise<boolean>((r) => {
        decide = r;
      });
      await click("Show");
      const stop = stack.addBlocker(() => gate);
      await click("Hide");
      await click("Show");
      stop();
      expect(stack.getQueuedSnapshot()).toHaveLength(1);
      decide(allow);
      await new Promise((r) => setTimeout(r, 0));
      expect(stack.getQueuedSnapshot()).toHaveLength(allow ? 0 : 1);
      expect(onResolved.mock.calls).toEqual(allow ? [[undefined]] : []);

      await stack.dismiss(stack.find(["first"])!, undefined);
      if (allow) {
        await click("Hide");
        await click("Show");
      }
      expect(stack.getSnapshot().map((l) => [l.key, l.phase])).toEqual([
        [["modal", "rejects"], "active"],
      ]);
      await click("Hide");
      expect(stack.getSnapshot()).toHaveLength(0);
      cleanup();
    }
  });

  it("after a failed validation, closing asks no blocker", async () => {
    const { stack, click } = setup({
      validate: () => {
        throw new Error("invalid");
      },
    });
    const blocker = vi.fn(() => true);
    stack.addBlocker(blocker);
    await collectUnhandled(() => click("Show"));
    await click("Hide");
    expect(blocker).not.toHaveBeenCalled();
  });

  it("cancelAll is quiet, and the layer opens again", async () => {
    const { stack, onResolved, click } = setup({});
    const unhandled = await collectUnhandled(async () => {
      await click("Show");
      expect(stack.getSnapshot()).toHaveLength(1);
      await stack.cancelAll();
    });
    expect(unhandled).toEqual([]);
    expect(onResolved).not.toHaveBeenCalled();
    expect(stack.getSnapshot()).toHaveLength(0);

    await click("Hide");
    await click("Show");
    expect(stack.getSnapshot()).toHaveLength(1);
    await click("Hide");
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("after cancelAll, closing leaves another same-key layer alone", async () => {
    const { client, stack, click } = setup({});
    await collectUnhandled(async () => {
      await click("Show");
      await stack.cancelAll();
    });
    void client.open({
      stack: "modal",
      key: ["modal", "rejects"],
      payload: { title: "Other" },
      component: ModalDialog,
    });
    await click("Hide");
    expect(stack.getSnapshot()).toHaveLength(1);
  });

  it("a failed loadFn is reported once; the failed layer closes and opens again", async () => {
    const error = new Error("load failed");
    const loadFn = vi.fn().mockRejectedValueOnce(error).mockResolvedValue(1);
    const { stack, click } = setup({ loadFn });
    const unhandled = await collectUnhandled(() => click("Show"));
    expect(unhandled).toEqual([error]);
    expect(stack.getSnapshot()[0]?.phase).toBe("error");

    await click("Hide");
    expect(stack.getSnapshot()).toHaveLength(0);
    await click("Show");
    expect(stack.getSnapshot()[0]?.phase).toBe("active");
  });

  it("a failed layer that upsert loads again: onResolved hears its answer once", async () => {
    const loadFn = vi
      .fn()
      .mockRejectedValueOnce(new Error("one"))
      .mockRejectedValueOnce(new Error("two"))
      .mockResolvedValue(1);
    const { client, stack, onResolved, click } = setup({ loadFn });
    const retry = async () => {
      const answer = client.open({
        stack: "modal",
        key: ["modal", "rejects"],
        payload: { title: "Again" },
        upsert: true,
        loadFn,
      });
      answer.catch(() => {});
      await new Promise((r) => setTimeout(r, 0));
      return { answer };
    };
    await collectUnhandled(() => click("Show"));
    await retry();
    expect(stack.getSnapshot()[0]?.phase).toBe("error");
    const { answer } = await retry();
    expect(stack.getSnapshot().map((l) => l.phase)).toEqual(["active"]);
    expect(onResolved).not.toHaveBeenCalled();

    const layer = stack.getLayer(stack.getSnapshot()[0]!.id)!;
    await stack.dismiss(layer, true as never);
    expect(await answer).toBe(true);
    await new Promise((r) => setTimeout(r, 0));
    expect(onResolved.mock.calls).toEqual([[true]]);

    await click("Hide");
    await click("Show");
    expect(stack.getSnapshot().map((l) => l.phase)).toEqual(["active"]);
    await click("Hide");
    expect(stack.getSnapshot()).toHaveLength(0);
    expect(onResolved).toHaveBeenCalledTimes(2);
  });

  it("a failed layer that nobody loads again is closed without an answer", async () => {
    const loadFn = vi.fn().mockRejectedValue(new Error("gone"));
    const { stack, onResolved, click } = setup({ loadFn });
    await collectUnhandled(() => click("Show"));
    await click("Hide");
    expect(stack.getSnapshot()).toHaveLength(0);
    expect(onResolved).not.toHaveBeenCalled();
  });

  it("a failed validation is reported once; it opens again", async () => {
    let valid = false;
    const { stack, click } = setup({
      validate: (input) => {
        if (!valid) throw new Error("invalid");
        return input as { title: string };
      },
    });
    const unhandled = await collectUnhandled(() => click("Show"));
    expect(unhandled).toHaveLength(1);
    expect(isPayloadValidationError(unhandled[0])).toBe(true);
    expect(stack.getSnapshot()).toHaveLength(0);

    valid = true;
    await click("Hide");
    await click("Show");
    expect(stack.getSnapshot()).toHaveLength(1);
  });
});
