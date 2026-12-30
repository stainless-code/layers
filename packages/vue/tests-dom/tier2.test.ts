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
import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { defineComponent, h, KeepAlive, nextTick, ref } from "vue";

import {
  createStackHook,
  provideLayerClient,
  StackOutlet,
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

  return h("div", { role: "dialog", "aria-label": props.payload.title }, [
    h("span", { "data-testid": "status" }, props.actionStatus),
    h(
      "button",
      {
        type: "button",
        onClick: () =>
          void flow
            .run(async () => {
              await saveDeferred!.promise;
            })
            .orEnd(true),
      },
      "Save",
    ),
  ]);
}

const saveOptions = layerOptions<{ title: string }, boolean>({
  stack: "confirm",
  key: ["save", "export"],
  component: SaveDialog,
  exitingDelay: 0,
});

describe("Vue adapter — useMutationFlow", () => {
  it("drives actionStatus to running, then ends on success", async () => {
    const client = new LayerClient();
    saveDeferred = createDeferred();

    const App = defineComponent({
      setup() {
        provideLayerClient(client);
        return () => h(StackOutlet, { stack: "confirm" });
      },
    });

    const wrapper = mount(App);

    const pending = client.open({
      ...saveOptions,
      payload: { title: "Save export" },
    });

    await nextTick();
    await flushPromises();

    expect(wrapper.find('[role="dialog"]').exists()).toBe(true);
    expect(wrapper.get('[data-testid="status"]').text()).toBe("idle");

    await wrapper.get("button").trigger("click");
    await nextTick();

    expect(wrapper.get('[data-testid="status"]').text()).toBe("running");

    saveDeferred.resolve();
    await flushPromises();

    await expect(pending).resolves.toBe(true);
    await nextTick();
    await flushPromises();

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
  });
});

const childPending = { current: null as Promise<string> | null };

function ChildDialog(props: LayerComponentProps<{ label: string }, string>) {
  return h("div", { role: "dialog", "aria-label": props.payload.label }, [
    h("p", props.payload.label),
    h(
      "button",
      { type: "button", onClick: () => props.call.end("done") },
      "Done",
    ),
  ]);
}

const childOptions = layerOptions<{ label: string }, string>({
  key: ["drawer", "child"],
  component: ChildDialog,
  exitingDelay: 0,
});

function ParentDrawer(props: LayerComponentProps<{ title: string }, boolean>) {
  const group = useLayerGroup(props.call);
  return h("div", { role: "dialog", "aria-label": props.payload.title }, [
    h("h2", props.payload.title),
    h(
      "button",
      {
        type: "button",
        onClick: () => {
          childPending.current = group.open({
            ...childOptions,
            payload: { label: "Child" },
          });
        },
      },
      "Open child",
    ),
    h(group.Outlet),
    h(
      "button",
      { type: "button", onClick: () => props.call.end(false) },
      "Close",
    ),
  ]);
}

const parentOptions = layerOptions<{ title: string }, boolean>({
  stack: "drawer",
  key: ["drawer", "parent"],
  component: ParentDrawer,
  exitingDelay: 0,
});

describe("Vue adapter — useLayerGroup", () => {
  it("scope and gcTime take effect", () => {
    const client = new LayerClient();
    let group!: ReturnType<typeof useLayerGroup>;
    const call = { stackId: "p", layerId: "1" } as never;
    const options = { scope: { strategy: "serial" }, gcTime: 10_000 } as const;
    const Child = defineComponent({
      setup() {
        group = useLayerGroup(call, options);
        return () => null;
      },
    });
    mount(
      defineComponent({
        setup() {
          provideLayerClient(client);
          return () => h(Child);
        },
      }),
    );
    const stack = client.getStack(group.stackId);
    for (const n of [1, 2]) void group.open({ key: ["c"], payload: n });
    expect(stack.options.gcTime).toBe(10_000);
    expect(stack.getSnapshot().map((l) => l.payload)).toEqual([1]);
    expect(stack.getQueuedSnapshot().map((l) => l.payload)).toEqual([2]);
  });

  it("opens a nested layer through group.Outlet", async () => {
    const client = new LayerClient();

    const App = defineComponent({
      setup() {
        provideLayerClient(client);
        return () => h(StackOutlet, { stack: "drawer" });
      },
    });

    const wrapper = mount(App);

    void client.open({
      ...parentOptions,
      payload: { title: "Parent" },
    });

    await nextTick();
    await flushPromises();

    expect(wrapper.find('[role="dialog"][aria-label="Parent"]').exists()).toBe(
      true,
    );

    await wrapper.get("button").trigger("click");
    await nextTick();
    await flushPromises();

    expect(wrapper.find('[role="dialog"][aria-label="Child"]').exists()).toBe(
      true,
    );
    expect(wrapper.text()).toContain("Child");
  });

  it("auto-drains the child stack when the parent is dismissed", async () => {
    const client = new LayerClient();

    const App = defineComponent({
      setup() {
        provideLayerClient(client);
        return () => h(StackOutlet, { stack: "drawer" });
      },
    });

    const wrapper = mount(App);

    void client.open({
      ...parentOptions,
      payload: { title: "Parent" },
    });

    await nextTick();
    await flushPromises();

    const openChildBtn = wrapper
      .findAll("button")
      .find((b) => b.text() === "Open child")!;
    await openChildBtn.trigger("click");
    await nextTick();
    await flushPromises();

    expect(wrapper.find('[role="dialog"][aria-label="Child"]').exists()).toBe(
      true,
    );

    const closeBtn = wrapper
      .findAll("button")
      .find((b) => b.text() === "Close")!;
    await closeBtn.trigger("click");
    await nextTick();
    await flushPromises();

    expect(wrapper.find('[role="dialog"][aria-label="Child"]').exists()).toBe(
      false,
    );
    expect(wrapper.find('[role="dialog"][aria-label="Parent"]').exists()).toBe(
      false,
    );
  });

  it("resolves group.open when the child layer ends", async () => {
    const client = new LayerClient();
    childPending.current = null;

    const App = defineComponent({
      setup() {
        provideLayerClient(client);
        return () => h(StackOutlet, { stack: "drawer" });
      },
    });

    const wrapper = mount(App);

    void client.open({
      ...parentOptions,
      payload: { title: "Parent" },
    });

    await nextTick();
    await flushPromises();

    const openChildBtn = wrapper
      .findAll("button")
      .find((b) => b.text() === "Open child")!;
    await openChildBtn.trigger("click");
    await nextTick();
    await flushPromises();

    const doneBtn = wrapper.findAll("button").find((b) => b.text() === "Done")!;
    await doneBtn.trigger("click");
    await flushPromises();

    await expect(childPending.current).resolves.toBe("done");
  });
});

function ModalDialog(props: LayerComponentProps<{ title: string }, boolean>) {
  return h("div", { role: "dialog", "aria-label": props.payload.title }, [
    h("h2", props.payload.title),
    h(
      "button",
      { type: "button", onClick: () => props.call.end(true) },
      "Confirm",
    ),
  ]);
}

const modalLayerOpts = {
  key: ["modal", "settings"],
  component: ModalDialog,
  exitingDelay: 0,
};

describe("Vue adapter — createStackHook", () => {
  it("useAppStack.open binds the stack", async () => {
    const client = new LayerClient();
    const { StackProvider, useAppStack, AppHost } = createStackHook({
      stack: "modal",
    });
    let pending: Promise<boolean> | undefined;

    const Trigger = defineComponent({
      setup() {
        const { open } = useAppStack();
        return () =>
          h(
            "button",
            {
              type: "button",
              onClick: () => {
                pending = open({
                  ...modalLayerOpts,
                  payload: { title: "Settings" },
                });
              },
            },
            "Open",
          );
      },
    });

    const App = defineComponent({
      setup() {
        return () =>
          h(StackProvider, { client }, () => [h(AppHost), h(Trigger)]);
      },
    });

    const wrapper = mount(App);

    await wrapper.get("button").trigger("click");
    await nextTick();
    await flushPromises();

    expect(wrapper.find('[role="dialog"]').exists()).toBe(true);
    expect(wrapper.text()).toContain("Settings");
    expect(client.getStack("modal").getSnapshot()).toHaveLength(1);
    expect(pending).toBeDefined();

    const confirmBtn = wrapper
      .findAll("button")
      .find((b) => b.text() === "Confirm")!;
    await confirmBtn.trigger("click");
    await flushPromises();

    await expect(pending!).resolves.toBe(true);
    await nextTick();
    await flushPromises();

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
    expect(client.getStack("modal").getSnapshot()).toHaveLength(0);
  });

  it("AppHost applies Host chrome", async () => {
    const client = new LayerClient();
    const { StackProvider, AppHost } = createStackHook({
      stack: "modal",
      Host: defineComponent({
        setup(_, { slots }) {
          return () => h("div", { "data-testid": "chrome" }, slots.default?.());
        },
      }),
    });

    const App = defineComponent({
      setup() {
        return () => h(StackProvider, { client }, () => h(AppHost));
      },
    });

    const wrapper = mount(App);
    await nextTick();

    expect(wrapper.find('[data-testid="chrome"]').exists()).toBe(true);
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

    const ControlledLayer = defineComponent({
      setup() {
        const open = ref(false);
        return () => [
          h(
            "button",
            { type: "button", onClick: () => (open.value = true) },
            "Show",
          ),
          h(
            "button",
            { type: "button", onClick: () => (open.value = false) },
            "Hide",
          ),
          h(AppLayer, {
            options: layerOpts,
            open: open.value,
            payload: { title: "Controlled" },
            onResolved,
          }),
        ];
      },
    });

    const App = defineComponent({
      setup() {
        return () =>
          h(StackProvider, { client }, () => [h(AppHost), h(ControlledLayer)]);
      },
    });

    const wrapper = mount(App);

    const showBtn = wrapper.findAll("button").find((b) => b.text() === "Show")!;
    await showBtn.trigger("click");
    await nextTick();
    await flushPromises();

    expect(wrapper.find('[role="dialog"]').exists()).toBe(true);
    expect(wrapper.text()).toContain("Controlled");

    const confirmBtn = wrapper
      .findAll("button")
      .find((b) => b.text() === "Confirm")!;
    await confirmBtn.trigger("click");
    await flushPromises();

    expect(onResolved).toHaveBeenCalledWith(true);
    await nextTick();
    await flushPromises();

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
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

    const ControlledLayer = defineComponent({
      setup() {
        const open = ref(false);
        return () => [
          h(
            "button",
            { type: "button", onClick: () => (open.value = true) },
            "Show",
          ),
          h(
            "button",
            { type: "button", onClick: () => (open.value = false) },
            "Hide",
          ),
          h(AppLayer, {
            options: layerOpts,
            open: open.value,
            payload: { title: "Dismiss me" },
          }),
        ];
      },
    });

    const App = defineComponent({
      setup() {
        return () =>
          h(StackProvider, { client }, () => [h(AppHost), h(ControlledLayer)]);
      },
    });

    const wrapper = mount(App);

    const showBtn = wrapper.findAll("button").find((b) => b.text() === "Show")!;
    await showBtn.trigger("click");
    await nextTick();
    await flushPromises();

    expect(wrapper.find('[role="dialog"]').exists()).toBe(true);

    const hideBtn = wrapper.findAll("button").find((b) => b.text() === "Hide")!;
    await hideBtn.trigger("click");
    await nextTick();
    await flushPromises();

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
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
    const open = ref(false);
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(StackProvider, { client }, () => [
            h(AppHost),
            h(AppLayer, {
              options: layerOpts as LayerOptions<unknown, unknown>,
              open: open.value,
              payload: { title: "Controlled" },
              onResolved,
            }),
          ]),
      }),
    );
    const stack = client.getStack("modal");
    const setOpen = async (value: boolean) => {
      open.value = value;
      await nextTick();
      await flushPromises();
    };
    return { client, stack, wrapper, onResolved, setOpen };
  }

  it("a quick close and reopen keeps control of the new layer", async () => {
    const { stack, onResolved, setOpen } = setup({});
    let release!: () => void;
    const gate = new Promise<boolean>((r) => {
      release = () => r(true);
    });
    stack.addBlocker(() => gate);
    await setOpen(true);
    await setOpen(false);
    await setOpen(true);
    expect(stack.getSnapshot()).toHaveLength(2);

    release();
    await new Promise((r) => setTimeout(r, 0));
    expect(stack.getSnapshot()).toHaveLength(1);
    expect(onResolved).not.toHaveBeenCalled();
    await setOpen(false);
    expect(stack.getSnapshot()).toHaveLength(0);
    expect(onResolved).toHaveBeenCalledTimes(1);
  });

  it("after a failed validation, closing leaves another same-key layer alone", async () => {
    const { client, stack, setOpen } = setup({
      validate: () => {
        throw new Error("invalid");
      },
    });
    expect(await collectUnhandled(() => setOpen(true))).toHaveLength(1);
    void client.open({
      stack: "modal",
      key: ["modal", "rejects"],
      payload: { title: "Other" },
      component: ModalDialog,
    });
    await setOpen(false);
    expect(stack.getSnapshot()).toHaveLength(1);
  });

  it("after onLoadError advance, closing leaves another same-key layer alone", async () => {
    const error = new Error("load failed");
    const { client, stack, setOpen } = setup(
      { loadFn: () => Promise.reject(error) },
      { scope: { strategy: "serial", onLoadError: "advance" } },
    );
    expect(await collectUnhandled(() => setOpen(true))).toEqual([error]);
    expect(stack.getSnapshot()).toHaveLength(0);
    void client.open({
      stack: "modal",
      key: ["modal", "rejects"],
      payload: { title: "Other" },
      component: ModalDialog,
    });
    await setOpen(false);
    expect(stack.getSnapshot()).toHaveLength(1);
  });

  it("KeepAlive hides and shows it: with upsert and a blocker, it waits and appears", async () => {
    const client = new LayerClient();
    const stack = client.ensureStack("modal", {
      scope: { strategy: "serial" },
    });
    const first = stack.open({ key: ["first"], payload: 0 });
    const blocker = vi.fn(() => true);
    stack.addBlocker(blocker);
    const onResolved = vi.fn();
    const { StackProvider, AppLayer } = createStackHook({ stack: "modal" });
    const shown = ref(true);
    const Inner = defineComponent({
      setup: () => () =>
        h(AppLayer, {
          options: { key: ["t"], upsert: true },
          open: true,
          payload: 1,
          onResolved,
        }),
    });
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            StackProvider,
            { client },
            {
              default: () =>
                h(KeepAlive, null, {
                  default: () => (shown.value ? h(Inner) : undefined),
                }),
            },
          ),
      }),
    );
    for (const value of [false, true]) {
      shown.value = value;
      await flushPromises();
    }
    expect(stack.getQueuedSnapshot()).toHaveLength(1);
    expect(blocker).not.toHaveBeenCalled();
    await stack.dismiss(first, undefined, { force: true });
    expect(stack.getSnapshot().map((l) => l.key)).toEqual([["t"]]);
    expect(onResolved).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("refs that others read while it opens or closes do not open it again", async () => {
    const wait = () => new Promise((r) => setTimeout(r, 5));
    for (const place of ["none", "loadFn", "validate", "blocker"] as const)
      for (const early of [true, false]) {
        const client = new LayerClient();
        const stack = client.getStack("modal");
        const source = ref(0);
        const read = (where: string) => (where === place ? source.value : 0);
        stack.addBlocker(() => read("blocker") >= 0);
        const loadFn = vi.fn(() => read("loadFn"));
        const { StackProvider, AppLayer } = createStackHook({ stack: "modal" });
        const wrapper = mount(
          defineComponent({
            setup: () => () =>
              h(
                StackProvider,
                { client },
                {
                  default: () =>
                    h(AppLayer, {
                      options: {
                        key: ["k"],
                        loadFn,
                        validate: (input: unknown) => (read("validate"), input),
                      },
                      open: true,
                      payload: 1,
                    }),
                },
              ),
          }),
        );
        await wait();
        if (early) source.value = 1;
        await wait();
        expect(stack.getSnapshot(), place).toHaveLength(1);
        await stack.dismiss(stack.find(["k"])!, undefined);
        source.value = 2;
        await wait();
        expect(stack.getSnapshot(), place).toHaveLength(0);
        expect(loadFn, place).toHaveBeenCalledTimes(1);
        wrapper.unmount();
      }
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
      const shows = ref(["a", "b"]);
      const wrapper = mount(
        defineComponent({
          setup: () => () =>
            h(
              StackProvider,
              { client },
              {
                default: () =>
                  ["a", "b"].map((id) =>
                    h(AppLayer, {
                      key: id,
                      options,
                      open: shows.value.includes(id),
                      payload: id,
                      onResolved: (r: unknown) => onResolved(id, r),
                    }),
                  ),
              },
            ),
        }),
      );
      await wait(30);
      dirty = true;
      shows.value = [last];
      await wait(30);
      expect(stack.getSnapshot(), first).toHaveLength(1);
      expect(blocker, first).not.toHaveBeenCalled();
      dirty = false;
      shows.value = [];
      await wait(30);
      expect(stack.getSnapshot(), first).toHaveLength(0);
      expect(onResolved.mock.calls, first).toEqual([[last, undefined]]);
      wrapper.unmount();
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
      const id = ref("dialog");
      const wrapper = mount(
        defineComponent({
          setup: () => () =>
            h(
              StackProvider,
              { client },
              {
                default: () => {
                  const payload = id.value;
                  return h(AppLayer, {
                    key: payload,
                    options: { key: ["k"], upsert: true },
                    open: true,
                    payload,
                    onResolved: (r: unknown) => onResolved(payload, r),
                  });
                },
              },
            ),
        }),
      );
      await wait(50);
      id.value = "drawer";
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
      wrapper.unmount();
    }
  });

  it("unmounting while it opens leaves no layer behind", async () => {
    const { stack, wrapper, setOpen } = setup({});
    const stop = stack.subscribe(() => {
      stop();
      wrapper.unmount();
    });
    await setOpen(true);
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("closing while it waits takes it out of the queue; it opens again", async () => {
    const { client, stack, onResolved, setOpen } = setup(
      { exitingDelay: 50 },
      { scope: { strategy: "serial" } },
    );
    void client.open({ stack: "modal", key: ["first"], payload: 0 });
    await setOpen(true);
    expect(stack.getQueuedSnapshot()).toHaveLength(1);
    await setOpen(false);
    expect(stack.getQueuedSnapshot()).toHaveLength(0);
    expect(onResolved.mock.calls).toEqual([[undefined]]);

    await setOpen(true);
    expect(stack.getQueuedSnapshot()).toHaveLength(1);
    await stack.dismiss(stack.find(["first"])!, undefined);
    expect(stack.getSnapshot().map((l) => l.key)).toEqual([
      ["modal", "rejects"],
    ]);
  });

  it("unmounting while it waits takes it out of the queue", async () => {
    const { client, stack, wrapper, setOpen } = setup(
      {},
      { scope: { strategy: "serial" } },
    );
    void client.open({ stack: "modal", key: ["first"], payload: 0 });
    await setOpen(true);
    wrapper.unmount();
    await new Promise((r) => setTimeout(r, 20));
    expect(stack.getQueuedSnapshot()).toHaveLength(0);
    await stack.dismiss(stack.find(["first"])!, undefined);
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("the late answer of an old open does not reach onResolved", async () => {
    const { stack, onResolved, setOpen } = setup({});
    let release!: () => void;
    const gate = new Promise<boolean>((r) => {
      release = () => r(true);
    });
    await setOpen(true);
    const old = stack.getSnapshot()[0]!.id;
    stack.addBlocker((l) => (l.id === old ? gate : true));
    await setOpen(false);
    await setOpen(true);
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
      const open = ref(true);
      const layer = (key: string) =>
        h(AppLayer, {
          options: { key: [key], loadFn } as LayerOptions<unknown, unknown>,
          open: open.value,
          payload: 1,
        });
      const wrapper = mount(
        defineComponent({
          setup: () => () =>
            h(StackProvider, { client }, () => [layer("a"), layer("b")]),
        }),
      );
      await tick();
      expect(stack.getSnapshot()).toHaveLength(1);
      expect(stack.getQueuedSnapshot()).toHaveLength(1);
      loadFn.mockClear();
      if (leave === "close") open.value = false;
      else wrapper.unmount();
      await tick();
      expect(loadFn).not.toHaveBeenCalled();
      expect(stack.getSnapshot()).toHaveLength(0);
      expect(stack.getQueuedSnapshot()).toHaveLength(0);
    }
  });

  it("with upsert, reopening while the close is undecided keeps one layer", async () => {
    for (const allow of [false, true]) {
      const { client, stack, onResolved, setOpen } = setup(
        { upsert: true },
        { scope: { strategy: "serial" } },
      );
      void client.open({ stack: "modal", key: ["first"], payload: 0 });
      let decide!: (allow: boolean) => void;
      const gate = new Promise<boolean>((r) => {
        decide = r;
      });
      await setOpen(true);
      const stop = stack.addBlocker(() => gate);
      await setOpen(false);
      await setOpen(true);
      stop();
      expect(stack.getQueuedSnapshot()).toHaveLength(1);
      decide(allow);
      await new Promise((r) => setTimeout(r, 0));
      expect(stack.getQueuedSnapshot()).toHaveLength(allow ? 0 : 1);
      expect(onResolved.mock.calls).toEqual(allow ? [[undefined]] : []);

      await stack.dismiss(stack.find(["first"])!, undefined);
      if (allow) {
        await setOpen(false);
        await setOpen(true);
      }
      expect(stack.getSnapshot().map((l) => [l.key, l.phase])).toEqual([
        [["modal", "rejects"], "active"],
      ]);
      await setOpen(false);
      expect(stack.getSnapshot()).toHaveLength(0);
    }
  });

  it("after a failed validation, closing asks no blocker", async () => {
    const { stack, setOpen } = setup({
      validate: () => {
        throw new Error("invalid");
      },
    });
    const blocker = vi.fn(() => true);
    stack.addBlocker(blocker);
    await collectUnhandled(() => setOpen(true));
    await setOpen(false);
    expect(blocker).not.toHaveBeenCalled();
  });

  it("cancelAll is quiet, and the layer opens again", async () => {
    const { stack, onResolved, setOpen } = setup({});
    const unhandled = await collectUnhandled(async () => {
      await setOpen(true);
      expect(stack.getSnapshot()).toHaveLength(1);
      await stack.cancelAll();
    });
    expect(unhandled).toEqual([]);
    expect(onResolved).not.toHaveBeenCalled();
    expect(stack.getSnapshot()).toHaveLength(0);

    await setOpen(false);
    await setOpen(true);
    expect(stack.getSnapshot()).toHaveLength(1);
    await setOpen(false);
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("after cancelAll, closing leaves another same-key layer alone", async () => {
    const { client, stack, setOpen } = setup({});
    await collectUnhandled(async () => {
      await setOpen(true);
      await stack.cancelAll();
    });
    void client.open({
      stack: "modal",
      key: ["modal", "rejects"],
      payload: { title: "Other" },
      component: ModalDialog,
    });
    await setOpen(false);
    expect(stack.getSnapshot()).toHaveLength(1);
  });

  it("a failed loadFn is reported once; the failed layer closes and opens again", async () => {
    const error = new Error("load failed");
    const loadFn = vi.fn().mockRejectedValueOnce(error).mockResolvedValue(1);
    const { stack, setOpen } = setup({ loadFn });
    const unhandled = await collectUnhandled(() => setOpen(true));
    expect(unhandled).toEqual([error]);
    expect(stack.getSnapshot()[0]?.phase).toBe("error");

    await setOpen(false);
    expect(stack.getSnapshot()).toHaveLength(0);
    await setOpen(true);
    expect(stack.getSnapshot()[0]?.phase).toBe("active");
  });

  it("a failed layer that upsert loads again: onResolved hears its answer once", async () => {
    const loadFn = vi
      .fn()
      .mockRejectedValueOnce(new Error("one"))
      .mockRejectedValueOnce(new Error("two"))
      .mockResolvedValue(1);
    const { client, stack, onResolved, setOpen } = setup({ loadFn });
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
    await collectUnhandled(() => setOpen(true));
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

    await setOpen(false);
    await setOpen(true);
    expect(stack.getSnapshot().map((l) => l.phase)).toEqual(["active"]);
    await setOpen(false);
    expect(stack.getSnapshot()).toHaveLength(0);
    expect(onResolved).toHaveBeenCalledTimes(2);
  });

  it("a failed layer that nobody loads again is closed without an answer", async () => {
    const loadFn = vi.fn().mockRejectedValue(new Error("gone"));
    const { stack, onResolved, setOpen } = setup({ loadFn });
    await collectUnhandled(() => setOpen(true));
    await setOpen(false);
    expect(stack.getSnapshot()).toHaveLength(0);
    expect(onResolved).not.toHaveBeenCalled();
  });

  it("a failed validation is reported once; it opens again", async () => {
    let valid = false;
    const { stack, setOpen } = setup({
      validate: (input) => {
        if (!valid) throw new Error("invalid");
        return input as { title: string };
      },
    });
    const unhandled = await collectUnhandled(() => setOpen(true));
    expect(unhandled).toHaveLength(1);
    expect(isPayloadValidationError(unhandled[0])).toBe(true);
    expect(stack.getSnapshot()).toHaveLength(0);

    valid = true;
    await setOpen(false);
    await setOpen(true);
    expect(stack.getSnapshot()).toHaveLength(1);
  });
});
