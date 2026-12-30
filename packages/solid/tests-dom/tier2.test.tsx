import { cleanup, render, screen } from "@solidjs/testing-library";
import type {
  LayerComponentProps,
  LayerOptions,
  StackOptions,
} from "@stainless-code/layers";
import {
  isPayloadValidationError,
  LayerClient,
  layerOptions,
} from "@stainless-code/layers";
import { createSignal, For } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createStackHook,
  LayerClientContext,
  StackOutlet,
  useLayerClient,
  useLayerGroup,
  useMutationFlow,
} from "../src/index";
import type { AppLayerProps } from "../src/index";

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

function createDeferred(): {
  promise: Promise<void>;
  resolve: () => void;
} {
  let resolve!: () => void;
  const promise = new Promise<void>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

let saveDeferred: ReturnType<typeof createDeferred> | null = null;

function SaveDialog(props: LayerComponentProps<{ title: string }, boolean>) {
  const flow = useMutationFlow(props.call);

  return (
    <div role="dialog" aria-label={props.payload.title}>
      <span data-testid="pending">{String(flow.pending())}</span>
      <span data-testid="status">{props.actionStatus}</span>
      <button
        type="button"
        onClick={() =>
          void flow
            .run(async () => {
              await saveDeferred!.promise;
            })
            .orEnd(true)
        }
      >
        Save
      </button>
    </div>
  );
}

const saveOptions = layerOptions<{ title: string }, boolean>({
  stack: "confirm",
  key: ["save", "export"],
  component: SaveDialog,
  exitingDelay: 0,
});

function MutationApp(props: { client: LayerClient }) {
  return (
    <LayerClientContext.Provider value={props.client}>
      <StackOutlet stack="confirm" />
    </LayerClientContext.Provider>
  );
}

describe("Solid adapter — useMutationFlow", () => {
  it("reflects pending idle→running in the DOM, then ends on success", async () => {
    const client = new LayerClient();
    saveDeferred = createDeferred();
    render(() => <MutationApp client={client} />);

    const pending = client.open({
      ...saveOptions,
      payload: { title: "Save export" },
    });

    await Promise.resolve();

    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByTestId("pending").textContent).toBe("false");
    expect(screen.getByTestId("status").textContent).toBe("idle");

    screen.getByText("Save").click();
    await Promise.resolve();

    expect(screen.getByTestId("pending").textContent).toBe("true");
    expect(screen.getByTestId("status").textContent).toBe("running");

    saveDeferred.resolve();
    await Promise.resolve();

    await expect(pending).resolves.toBe(true);
    await Promise.resolve();

    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

function ChildDialog(props: LayerComponentProps<{ label: string }, string>) {
  return (
    <div role="dialog" aria-label={props.payload.label}>
      <p>{props.payload.label}</p>
      <button type="button" onClick={() => props.call.end("done")}>
        Done
      </button>
    </div>
  );
}

const childOptions = layerOptions<{ label: string }, string>({
  key: ["drawer", "child"],
  component: ChildDialog,
  exitingDelay: 0,
});

function ParentDrawer(props: LayerComponentProps<{ title: string }, boolean>) {
  const group = useLayerGroup(props.call);

  return (
    <div role="dialog" aria-label={props.payload.title}>
      <h2>{props.payload.title}</h2>
      <button
        type="button"
        onClick={() => {
          void group.open({
            ...childOptions,
            payload: { label: "Child" },
          });
        }}
      >
        Open child
      </button>
      <group.Outlet />
      <button type="button" onClick={() => props.call.end(false)}>
        Close
      </button>
    </div>
  );
}

const parentOptions = layerOptions<{ title: string }, boolean>({
  stack: "drawer",
  key: ["drawer", "parent"],
  component: ParentDrawer,
  exitingDelay: 0,
});

function DrawerApp(props: { client: LayerClient }) {
  return (
    <LayerClientContext.Provider value={props.client}>
      <StackOutlet stack="drawer" />
    </LayerClientContext.Provider>
  );
}

describe("Solid adapter — useLayerGroup", () => {
  it("scope and gcTime take effect", () => {
    const client = new LayerClient();
    let group!: ReturnType<typeof useLayerGroup>;
    const call = { stackId: "p", layerId: "1" } as never;
    const options = { scope: { strategy: "serial" }, gcTime: 10_000 } as const;
    const Child = () => {
      group = useLayerGroup(call, options);
      return null;
    };
    render(() => (
      <LayerClientContext.Provider value={client}>
        <Child />
      </LayerClientContext.Provider>
    ));
    const stack = client.getStack(group.stackId);
    for (const n of [1, 2]) void group.open({ key: ["c"], payload: n });
    expect(stack.options.gcTime).toBe(10_000);
    expect(stack.getSnapshot().map((l) => l.payload)).toEqual([1]);
    expect(stack.getQueuedSnapshot().map((l) => l.payload)).toEqual([2]);
  });

  it("opens a nested layer through group.Outlet", async () => {
    const client = new LayerClient();
    render(() => <DrawerApp client={client} />);

    void client.open({
      ...parentOptions,
      payload: { title: "Parent" },
    });

    await Promise.resolve();

    expect(screen.getByRole("dialog", { name: "Parent" })).toBeTruthy();

    screen.getByText("Open child").click();
    await Promise.resolve();

    expect(screen.getByRole("dialog", { name: "Child" })).toBeTruthy();
    expect(screen.getByText("Child")).toBeTruthy();
  });

  it("auto-drains the child stack when the parent unmounts", async () => {
    const client = new LayerClient();
    render(() => <DrawerApp client={client} />);

    void client.open({
      ...parentOptions,
      payload: { title: "Parent" },
    });

    await Promise.resolve();

    screen.getByText("Open child").click();
    await Promise.resolve();

    expect(screen.getByRole("dialog", { name: "Child" })).toBeTruthy();

    screen.getByText("Close").click();
    await Promise.resolve();

    expect(screen.queryByRole("dialog", { name: "Child" })).toBeNull();
    expect(screen.queryByRole("dialog", { name: "Parent" })).toBeNull();
  });
});

function ModalDialog(props: LayerComponentProps<{ title: string }, boolean>) {
  return (
    <div role="dialog" aria-label={props.payload.title}>
      <h2>{props.payload.title}</h2>
      <button type="button" onClick={() => props.call.end(true)}>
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

describe("Solid adapter — createStackHook", () => {
  it("StackProvider + AppHost render a layer opened via useAppStack().open", async () => {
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

    render(() => (
      <StackProvider client={client}>
        <AppHost />
        <Trigger />
      </StackProvider>
    ));

    screen.getByText("Open").click();
    await Promise.resolve();

    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Settings")).toBeTruthy();
    expect(client.getStack("modal").getSnapshot()).toHaveLength(1);
    expect(pending).toBeDefined();

    screen.getByText("Confirm").click();
    await Promise.resolve();

    await expect(pending!).resolves.toBe(true);
    await Promise.resolve();

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(client.getStack("modal").getSnapshot()).toHaveLength(0);
  });

  it("in a browser, all providers of a hook share its client", () => {
    const { StackProvider } = createStackHook();
    const seen: LayerClient[] = [];
    const Probe = () => (seen.push(useLayerClient()), null);
    for (let i = 0; i < 2; i++) {
      const page = render(() => (
        <>
          <StackProvider children={<Probe />} />
          <StackProvider children={<Probe />} />
        </>
      ));
      page.unmount();
    }
    expect(seen).toHaveLength(4);
    expect(new Set(seen).size).toBe(1);
  });

  it("AppLayer controlled open renders and dismisses when open is false", async () => {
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
      const [open, setOpen] = createSignal(false);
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
            open={open()}
            payload={{ title: "Controlled" }}
            onResolved={onResolved}
          />
        </>
      );
    }

    render(() => (
      <StackProvider client={client}>
        <AppHost />
        <ControlledLayer />
      </StackProvider>
    ));

    screen.getByText("Show").click();
    await Promise.resolve();

    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Controlled")).toBeTruthy();

    screen.getByText("Confirm").click();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(onResolved).toHaveBeenCalledWith(true);
    expect(screen.queryByRole("dialog")).toBeNull();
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
      const [open, setOpen] = createSignal(false);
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
            open={open()}
            payload={{ title: "Dismiss me" }}
          />
        </>
      );
    }

    render(() => (
      <StackProvider client={client}>
        <AppHost />
        <ControlledLayer />
      </StackProvider>
    ));

    screen.getByText("Show").click();
    await Promise.resolve();

    expect(screen.getByRole("dialog")).toBeTruthy();

    screen.getByText("Hide").click();
    await Promise.resolve();

    expect(screen.queryByRole("dialog")).toBeNull();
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
      const [open, setOpen] = createSignal(false);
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
            open={open()}
            payload={{ title: "Controlled" }}
            onResolved={onResolved}
          />
        </>
      );
    }
    render(() => (
      <StackProvider client={client}>
        <AppHost />
        <ControlledLayer />
      </StackProvider>
    ));
    const stack = client.getStack("modal");
    const click = async (name: string) => {
      screen.getByText(name).click();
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

  it("the effect runs again: with upsert and a blocker, it waits and appears", async () => {
    const client = new LayerClient();
    const stack = client.ensureStack("modal", {
      scope: { strategy: "serial" },
    });
    const first = stack.open({ key: ["first"], payload: 0 });
    const blocker = vi.fn(() => true);
    stack.addBlocker(blocker);
    const onResolved = vi.fn();
    const { StackProvider, AppLayer } = createStackHook({ stack: "modal" });
    const [seen, setSeen] = createSignal(1);
    const validate = (input: unknown) => {
      seen();
      return input;
    };
    render(() => (
      <StackProvider client={client}>
        <AppLayer
          options={{ key: ["t"], upsert: true, validate }}
          open
          payload={1}
          onResolved={onResolved}
        />
      </StackProvider>
    ));
    await new Promise((r) => setTimeout(r, 10));
    setSeen(2);
    await new Promise((r) => setTimeout(r, 10));
    expect(stack.getQueuedSnapshot()).toHaveLength(1);
    expect(blocker).not.toHaveBeenCalled();
    await stack.dismiss(first, undefined, { force: true });
    expect(stack.getSnapshot().map((l) => l.key)).toEqual([["t"]]);
    expect(onResolved).not.toHaveBeenCalled();
  });

  describe("signals that others read while it opens or closes", () => {
    const wait = () => new Promise((r) => setTimeout(r, 5));
    const places = [
      "none",
      "loadFn",
      "validate",
      "blocker",
      "component",
      "subscriber",
    ] as const;
    async function run(place: (typeof places)[number]) {
      const client = new LayerClient();
      const stack = client.getStack("modal");
      const [signal, setSignal] = createSignal(0);
      const read = (where: (typeof places)[number]) =>
        where === place ? signal() : 0;
      stack.subscribe(() => read("subscriber"));
      stack.addBlocker(() => read("blocker") >= 0);
      const loadFn = vi.fn(() => read("loadFn"));
      const onResolved = vi.fn();
      const [open, setOpen] = createSignal(true);
      const { StackProvider, AppHost, AppLayer } = createStackHook({
        stack: "modal",
      });
      const view = render(() => (
        <StackProvider client={client}>
          <AppHost />
          <AppLayer
            options={{
              key: ["k"],
              loadFn,
              validate: (input) => (read("validate"), input),
              component: () => <p>{read("component")}</p>,
            }}
            open={open()}
            payload={1}
            onResolved={onResolved}
          />
        </StackProvider>
      ));
      await wait();
      return { stack, setSignal, setOpen, loadFn, onResolved, view };
    }

    it("do not open it again when they change after the answer", async () => {
      for (const place of places) {
        const { stack, setSignal, loadFn, onResolved, view } = await run(place);
        await stack.dismiss(stack.find(["k"])!, "yes" as never);
        await wait();
        expect(onResolved.mock.calls, place).toEqual([["yes"]]);
        setSignal(1);
        await wait();
        expect(stack.getSnapshot(), place).toHaveLength(0);
        expect(loadFn, place).toHaveBeenCalledTimes(1);
        view.unmount();
      }
    });

    it("change nothing before the answer", async () => {
      for (const place of places) {
        const { stack, setSignal, loadFn, onResolved, view } = await run(place);
        setSignal(1);
        await wait();
        expect(stack.getSnapshot(), place).toHaveLength(1);
        expect(loadFn, place).toHaveBeenCalledTimes(1);
        expect(onResolved, place).not.toHaveBeenCalled();
        view.unmount();
      }
    });

    it("`open` computed from a signal: only a change of its value counts", async () => {
      const client = new LayerClient();
      const stack = client.getStack("modal");
      const [count, setCount] = createSignal(1);
      const { StackProvider, AppLayer } = createStackHook({ stack: "modal" });
      const view = render(() => (
        <StackProvider client={client}>
          <AppLayer options={{ key: ["k"] }} open={count() > 0} payload={1} />
        </StackProvider>
      ));
      const layers = async (next: number) => {
        setCount(next);
        await wait();
        return stack.getSnapshot().length;
      };
      expect(await layers(2)).toBe(1);
      await stack.dismiss(stack.find(["k"])!, undefined);
      expect(await layers(3)).toBe(0);
      expect(await layers(0)).toBe(0);
      expect(await layers(1)).toBe(1);
      expect(await layers(0)).toBe(0);
      view.unmount();
    });

    it("a change of `open` still closes it and opens it again", async () => {
      for (const place of places) {
        const { stack, setSignal, setOpen, view } = await run(place);
        setOpen(false);
        await wait();
        expect(stack.getSnapshot(), place).toHaveLength(0);
        setSignal(1);
        await wait();
        expect(stack.getSnapshot(), place).toHaveLength(0);
        setOpen(true);
        await wait();
        expect(stack.getSnapshot(), place).toHaveLength(1);
        view.unmount();
      }
    });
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
      const [shows, setShows] = createSignal(["a", "b"]);
      const view = render(() => (
        <StackProvider client={client}>
          <For each={["a", "b"]}>
            {(id) => (
              <AppLayer
                options={options}
                open={shows().includes(id)}
                payload={id}
                onResolved={(r) => onResolved(id, r)}
              />
            )}
          </For>
        </StackProvider>
      ));
      await wait(30);
      dirty = true;
      setShows([last]);
      await wait(30);
      expect(stack.getSnapshot(), first).toHaveLength(1);
      expect(blocker, first).not.toHaveBeenCalled();
      dirty = false;
      setShows([]);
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
      const [ids, setIds] = createSignal(["dialog"]);
      const view = render(() => (
        <StackProvider client={client}>
          <For each={ids()}>
            {(id) => (
              <AppLayer
                options={{ key: ["k"], upsert: true }}
                open
                payload={id}
                onResolved={(r) => onResolved(id, r)}
              />
            )}
          </For>
        </StackProvider>
      ));
      await wait(50);
      setIds(["drawer"]);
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
      const [open, setOpen] = createSignal(true);
      const view = render(() => (
        <StackProvider client={client}>
          <AppLayer
            options={{ key: ["a"], loadFn }}
            open={open()}
            payload={1}
          />
          <AppLayer
            options={{ key: ["b"], loadFn }}
            open={open()}
            payload={2}
          />
        </StackProvider>
      ));
      await tick();
      expect(stack.getSnapshot()).toHaveLength(1);
      expect(stack.getQueuedSnapshot()).toHaveLength(1);
      loadFn.mockClear();
      if (leave === "close") setOpen(false);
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

  it("reopening before the cancel lands keeps control of the new layer", async () => {
    const { stack, click } = setup({});
    await click("Show");
    void stack.cancelAll();
    screen.getByText("Hide").click();
    await click("Show");
    expect(stack.getSnapshot()).toHaveLength(1);
    await click("Hide");
    expect(stack.getSnapshot()).toHaveLength(0);
  });
});
