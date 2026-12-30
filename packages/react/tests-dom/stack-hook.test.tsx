import type {
  LayerComponentProps,
  LayerOptions,
  StackOptions,
} from "@stainless-code/layers";
import { isPayloadValidationError, LayerClient } from "@stainless-code/layers";
import { createStackHook } from "@stainless-code/react-layers";
import type { AppLayerProps } from "@stainless-code/react-layers";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  Activity,
  Fragment,
  StrictMode,
  useLayoutEffect,
  useState,
} from "react";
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

describe("React adapter — createStackHook", () => {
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

  it("StrictMode: mounted open, it stays open until it is closed or unmounted", async () => {
    const client = new LayerClient();
    const stack = client.getStack("modal");
    const onResolved = vi.fn();
    const { StackProvider, AppLayer } = createStackHook({ stack: "modal" });
    const ui = (open: boolean) => (
      <StrictMode>
        <StackProvider client={client}>
          <AppLayer
            options={{ key: ["modal", "strict"] }}
            open={open}
            payload={{ title: "Strict" }}
            onResolved={onResolved}
          />
        </StackProvider>
      </StrictMode>
    );
    const settle = () => new Promise((r) => setTimeout(r, 0));
    const view = render(ui(true));
    await settle();
    expect(stack.getSnapshot()).toHaveLength(1);
    expect(onResolved).not.toHaveBeenCalled();
    view.rerender(ui(false));
    await settle();
    expect(stack.getSnapshot()).toHaveLength(0);
    view.rerender(ui(true));
    await settle();
    expect(stack.getSnapshot()).toHaveLength(1);
    view.unmount();
    await settle();
    expect(stack.getSnapshot()).toHaveLength(0);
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

  it("StrictMode with upsert: mounted open, it waits or stays, and appears", async () => {
    for (const occupied of [true, false]) {
      const client = new LayerClient();
      const stack = client.ensureStack("modal", {
        scope: { strategy: "serial" },
      });
      if (occupied) stack.open({ key: ["first"], payload: 0 });
      const onResolved = vi.fn();
      const { StackProvider, AppLayer } = createStackHook({ stack: "modal" });
      const view = render(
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
      await new Promise((r) => setTimeout(r, 0));
      expect(stack.getQueuedSnapshot()).toHaveLength(occupied ? 1 : 0);
      if (occupied) await stack.dismiss(stack.find(["first"])!, undefined);
      expect(stack.getSnapshot().map((l) => l.key)).toEqual([["t"]]);
      expect(onResolved).not.toHaveBeenCalled();
      view.unmount();
    }
  });

  it("a blocker that allows closing: mounted open while another is open, it waits and appears", async () => {
    const tick = () => new Promise((r) => setTimeout(r, 0));
    const blockers = {
      none: undefined,
      allows: () => true,
      vetoes: () => false,
      later: () => new Promise<boolean>((r) => setTimeout(() => r(true), 5)),
    };
    for (const strict of [true, false])
      for (const upsert of [true, false])
        for (const [name, answer] of Object.entries(blockers)) {
          const row = `${strict ? "StrictMode" : "plain"}, upsert ${upsert}, blocker ${name}`;
          const client = new LayerClient();
          const stack = client.ensureStack("modal", {
            scope: { strategy: "serial" },
          });
          const first = stack.open({ key: ["first"], payload: 0 });
          const blocker = vi.fn(answer);
          if (answer) stack.addBlocker(blocker);
          const onResolved = vi.fn();
          const { StackProvider, AppLayer } = createStackHook({
            stack: "modal",
          });
          const Mode = strict ? StrictMode : Fragment;
          const view = render(
            <Mode>
              <StackProvider client={client}>
                <AppLayer
                  options={{ key: ["t"], upsert }}
                  open
                  payload={1}
                  onResolved={onResolved}
                />
              </StackProvider>
            </Mode>,
          );
          await new Promise((r) => setTimeout(r, 10));
          expect(stack.getQueuedSnapshot(), row).toHaveLength(1);
          expect(blocker, row).not.toHaveBeenCalled();

          await stack.dismiss(first, undefined, { force: true });
          const shown = stack.getSnapshot();
          expect(
            shown.map((l) => [l.key, l.phase]),
            row,
          ).toEqual([[["t"], "active"]]);
          expect(onResolved, row).not.toHaveBeenCalled();

          const layer = stack.getLayer(shown[0]!.id)!;
          await stack.dismiss(layer, "yes" as never, { force: true });
          await tick();
          expect(onResolved.mock.calls, row).toEqual([["yes"]]);
          view.unmount();
        }
  });

  it("StrictMode: unmounting for real asks the blocker and closes", async () => {
    const client = new LayerClient();
    const stack = client.getStack("modal");
    const blocker = vi.fn(() => true);
    stack.addBlocker(blocker);
    const { StackProvider, AppLayer } = createStackHook({ stack: "modal" });
    const view = render(
      <StrictMode>
        <StackProvider client={client}>
          <AppLayer options={{ key: ["t"], upsert: true }} open payload={1} />
        </StackProvider>
      </StrictMode>,
    );
    await new Promise((r) => setTimeout(r, 0));
    view.unmount();
    await new Promise((r) => setTimeout(r, 0));
    expect(blocker).toHaveBeenCalledTimes(1);
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("mounted and unmounted in one go, it leaves no layer behind", async () => {
    const client = new LayerClient();
    const stack = client.getStack("modal");
    const { StackProvider, AppLayer } = createStackHook({ stack: "modal" });
    const view = render(
      <StackProvider client={client}>
        <AppLayer options={{ key: ["t"] }} open payload={1} />
      </StackProvider>,
    );
    view.unmount();
    await new Promise((r) => setTimeout(r, 0));
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("with upsert, a new AppLayer that replaces the old one opens its own layer", async () => {
    const client = new LayerClient();
    const stack = client.getStack("modal");
    const onResolved = vi.fn();
    const { StackProvider, AppLayer } = createStackHook({ stack: "modal" });
    const ui = (id: number) => (
      <StackProvider client={client}>
        <AppLayer
          key={id}
          options={{ key: ["t"], upsert: true }}
          open
          payload={id}
          onResolved={(r) => onResolved(id, r)}
        />
      </StackProvider>
    );
    const view = render(ui(1));
    await new Promise((r) => setTimeout(r, 0));
    view.rerender(ui(2));
    await new Promise((r) => setTimeout(r, 0));
    expect(stack.getSnapshot().map((l) => l.payload)).toEqual([2]);
    expect(onResolved.mock.calls).toEqual([[1, undefined]]);
  });

  describe("who owns the layer", () => {
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const blockers = {
      none: undefined,
      allows: () => true,
      vetoes: () => false,
      later: () => wait(5).then(() => true),
      never: () => new Promise<boolean>(() => {}),
    };
    function owned(answer?: () => boolean | Promise<boolean>) {
      const client = new LayerClient();
      const stack = client.getStack("modal");
      const blocker = vi.fn(answer);
      if (answer) stack.addBlocker(blocker);
      const onResolved = vi.fn();
      const hook = createStackHook({ stack: "modal" });
      const layer = (id: string, options: object = {}, open = true) => (
        <hook.AppLayer
          key={id}
          options={{ key: ["k"], upsert: true, ...options }}
          open={open}
          payload={id}
          onResolved={(r) => onResolved(id, r)}
        />
      );
      const shown = () =>
        stack
          .getSnapshot()
          .filter((l) => l.phase !== "dismissed")
          .map((l) => l.payload);
      const answerIt = async () => {
        const { id } = stack.getSnapshot()[0]!;
        await stack.dismiss(stack.getLayer(id)!, "yes" as never, {
          force: true,
        });
        await wait(0);
      };
      const { StackProvider } = hook;
      return {
        client,
        stack,
        blocker,
        onResolved,
        layer,
        shown,
        answerIt,
        StackProvider,
      };
    }

    it("a layout effect swaps it right after the mount: the new one stays and answers", async () => {
      for (const [name, answer] of Object.entries(blockers))
        for (const strict of [true, false]) {
          const row = `blocker ${name}, strict ${strict}`;
          const t = owned(answer);
          function Swap() {
            const [phone, setPhone] = useState(false);
            useLayoutEffect(() => setPhone(true), []);
            return t.layer(phone ? "drawer" : "dialog");
          }
          const Mode = strict ? StrictMode : Fragment;
          const view = render(
            <Mode>
              <t.StackProvider client={t.client}>
                <Swap />
              </t.StackProvider>
            </Mode>,
          );
          await wait(10);
          expect(t.shown(), row).toEqual(["drawer"]);
          expect(t.blocker, row).not.toHaveBeenCalled();
          t.onResolved.mockClear();
          await t.answerIt();
          expect(t.onResolved.mock.calls, row).toEqual([["drawer", "yes"]]);
          view.unmount();
        }
    });

    it("a later swap keeps the new one, whatever the blocker says", async () => {
      for (const [name, answer] of Object.entries(blockers)) {
        const t = owned(answer);
        const ui = (id: string) => (
          <t.StackProvider client={t.client}>{t.layer(id)}</t.StackProvider>
        );
        const view = render(ui("dialog"));
        await wait(0);
        view.rerender(ui("drawer"));
        await wait(10);
        expect(t.shown(), name).toEqual(["drawer"]);
        expect(t.blocker, name).not.toHaveBeenCalled();
        t.onResolved.mockClear();
        await t.answerIt();
        expect(t.onResolved.mock.calls, name).toEqual([["drawer", "yes"]]);
        view.unmount();
      }
    });

    it("a keyed reorder in StrictMode keeps each layer and asks nobody", async () => {
      for (const upsert of [true, false]) {
        const t = owned(blockers.later);
        const ui = (ids: string[]) => (
          <StrictMode>
            <t.StackProvider client={t.client}>
              {ids.map((id) => t.layer(id, { key: [id], upsert }))}
            </t.StackProvider>
          </StrictMode>
        );
        const view = render(ui(["a", "b", "c"]));
        await wait(10);
        view.rerender(ui(["c", "a", "b"]));
        await wait(20);
        expect(t.shown().toSorted()).toEqual(["a", "b", "c"]);
        expect(t.blocker).not.toHaveBeenCalled();
        expect(t.onResolved).not.toHaveBeenCalled();
        view.unmount();
      }
    });

    it("Activity hides and shows it before a slow blocker answers: it stays", async () => {
      for (const upsert of [true, false]) {
        const t = owned(() => wait(15).then(() => true));
        const ui = (mode: "visible" | "hidden", id: string) => (
          <t.StackProvider client={t.client}>
            <Activity mode={mode}>
              <Fragment key="same">{t.layer("t", { upsert })}</Fragment>
            </Activity>
            {id}
          </t.StackProvider>
        );
        const view = render(ui("visible", "1"));
        await wait(0);
        view.rerender(ui("hidden", "2"));
        await wait(5);
        expect(t.stack.getSnapshot()[0]?.dismissing).toBe(true);
        view.rerender(ui("visible", "3"));
        await wait(0);
        expect(t.stack.getSnapshot()[0]?.dismissing).toBe(false);
        await wait(20);
        expect(t.shown()).toEqual(["t"]);
        expect(t.onResolved).not.toHaveBeenCalled();
        view.unmount();
      }
    });

    it("another one takes the layer over and gets the answer: the hidden one doesn't hear it", async () => {
      const t = owned(() => wait(30).then(() => true));
      const ui = (tab: "a" | "both" | "b") => (
        <t.StackProvider client={t.client}>
          <Activity mode={tab === "b" ? "hidden" : "visible"}>
            <Fragment key="same">{t.layer("a", { upsert: false })}</Fragment>
          </Activity>
          {tab !== "a" && t.layer("b")}
        </t.StackProvider>
      );
      const view = render(ui("a"));
      await wait(0);
      view.rerender(ui("b"));
      await wait(40);
      expect(t.shown()).toEqual(["b"]);
      const { id } = t.stack.getSnapshot()[0]!;
      const answered = t.stack.dismiss(t.stack.getLayer(id)!, "yes" as never);
      await wait(5);
      view.rerender(ui("both"));
      await wait(0);
      expect(t.shown().toSorted()).toEqual(["a", "b"]);
      await answered;
      await wait(40);
      expect(t.onResolved.mock.calls).toEqual([["b", "yes"]]);
      expect(t.shown()).toEqual(["a"]);
      view.unmount();
    });

    it("the old one unmounts later than the new one opens: it closes nothing", async () => {
      const t = owned();
      const ui = (ids: string[]) => (
        <t.StackProvider client={t.client}>
          {ids.map((id) => t.layer(id))}
        </t.StackProvider>
      );
      const view = render(ui(["old"]));
      await wait(0);
      view.rerender(ui(["old", "new"]));
      await wait(0);
      view.rerender(ui(["new"]));
      await wait(0);
      expect(t.shown()).toEqual(["new"]);
      expect(t.onResolved).not.toHaveBeenCalled();
      await t.answerIt();
      expect(t.onResolved.mock.calls).toEqual([["new", "yes"]]);
      view.unmount();
    });

    it("two show the same layer: it stays until the last one lets go, whatever was refused before", async () => {
      const gone = { unmounts: undefined, closes: false } as const;
      for (const first of ["a", "b"])
        for (const [how, firstOpen] of Object.entries(gone))
          for (const [then, lastOpen] of Object.entries(gone)) {
            const row = `${first} ${how}, then the other ${then}`;
            const last = first === "a" ? "b" : "a";
            let dirty = false;
            const t = owned(() => !dirty);
            const ui = (open: Record<string, boolean | undefined>) => (
              <t.StackProvider client={t.client}>
                {["a", "b"].map((id) =>
                  open[id] === undefined ? null : t.layer(id, {}, open[id]),
                )}
              </t.StackProvider>
            );
            const view = render(ui({ a: true, b: true }));
            await wait(0);
            dirty = true;
            view.rerender(ui({ [first]: firstOpen, [last]: true }));
            await wait(0);
            expect(t.shown(), row).toEqual([last]);
            expect(t.blocker, row).not.toHaveBeenCalled();
            dirty = false;
            view.rerender(ui({ [first]: firstOpen, [last]: lastOpen }));
            await wait(0);
            expect(t.shown(), row).toEqual([]);
            expect(t.onResolved.mock.calls, row).toEqual([[last, undefined]]);
            view.unmount();
          }
    });

    it("two that swap through `open` in one commit keep the layer, in both directions", async () => {
      for (const [name, answer] of Object.entries(blockers))
        for (const strict of [true, false]) {
          const row = `blocker ${name}, strict ${strict}`;
          const t = owned(answer);
          const Mode = strict ? StrictMode : Fragment;
          const ui = (phone: boolean) => (
            <Mode>
              <t.StackProvider client={t.client}>
                {t.layer("dialog", {}, !phone)}
                {t.layer("drawer", {}, phone)}
              </t.StackProvider>
            </Mode>
          );
          const view = render(ui(false));
          await wait(0);
          for (const phone of [true, false]) {
            view.rerender(ui(phone));
            await wait(10);
            expect(t.shown(), row).toEqual([phone ? "drawer" : "dialog"]);
          }
          expect(t.blocker, row).not.toHaveBeenCalled();
          t.onResolved.mockClear();
          await t.answerIt();
          expect(t.onResolved.mock.calls, row).toEqual([["dialog", "yes"]]);
          view.unmount();
        }
    });

    it("two show the same layer: both hear the answer", async () => {
      const t = owned();
      const view = render(
        <t.StackProvider client={t.client}>
          {t.layer("a")}
          {t.layer("b")}
        </t.StackProvider>,
      );
      await wait(0);
      await t.answerIt();
      expect(t.onResolved.mock.calls.toSorted()).toEqual([
        ["a", "yes"],
        ["b", "yes"],
      ]);
      view.unmount();
    });
  });

  it("unmounting while it opens leaves no layer behind", async () => {
    const { stack, click } = setup({});
    const stop = stack.subscribe(() => {
      stop();
      cleanup();
    });
    await click("Show");
    await new Promise((r) => setTimeout(r, 20));
    expect(stack.getSnapshot()).toHaveLength(0);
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
