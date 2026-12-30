import type {
  LayerComponentProps,
  LayerOptions,
  StackOptions,
} from "@stainless-code/layers";
import { isPayloadValidationError, LayerClient } from "@stainless-code/layers";
import { LitElement, html } from "lit";
import { describe, expect, it, vi } from "vitest";

import {
  AppHostElement,
  createStackHook,
  defineStackElements,
} from "../src/index";
import type { AppLayerProps, StackProvider } from "../src/index";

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

defineStackElements();

class ModalDialogEl extends LitElement {
  static properties = {
    call: { attribute: false },
    payload: { attribute: false },
  };
  declare call: LayerComponentProps<{ title: string }, boolean>["call"];
  declare payload: { title: string };

  createRenderRoot(): this {
    return this;
  }

  render() {
    return html`<div role="dialog" aria-label=${this.payload.title}>
      <h2>${this.payload.title}</h2>
      <button type="button" @click=${() => void this.call.end(true)}>
        Confirm
      </button>
    </div>`;
  }
}
customElements.define("test-modal-dialog", ModalDialogEl);

const modalLayerOpts = {
  key: ["modal", "settings"],
  component: ModalDialogEl,
  exitingDelay: 0,
};

async function updateComplete(el: HTMLElement): Promise<void> {
  await (el as unknown as { updateComplete: Promise<unknown> }).updateComplete;
  await Promise.resolve();
}

describe("Lit adapter — createStackHook", () => {
  it("useAppStack.open binds the stack", async () => {
    const client = new LayerClient();
    const { useAppStack } = createStackHook({
      stack: "modal",
    });
    let pending: Promise<boolean> | undefined;

    class Trigger extends LitElement {
      #app = useAppStack(this);

      createRenderRoot(): this {
        return this;
      }

      render() {
        return html`<button
          type="button"
          @click=${() => {
            pending = this.#app.open({
              ...modalLayerOpts,
              payload: { title: "Settings" },
            });
          }}
        >
          Open
        </button>`;
      }
    }
    customElements.define("test-lit-trigger", Trigger);

    const provider = document.createElement("stack-provider") as StackProvider &
      HTMLElement;
    provider.client = client;
    const host = document.createElement("app-host") as AppHostElement &
      HTMLElement;
    host.stack = "modal";
    const trigger = document.createElement("test-lit-trigger");
    provider.append(host, trigger);
    document.body.appendChild(provider);
    await updateComplete(provider);
    await updateComplete(host);

    trigger.querySelector("button")!.click();
    await updateComplete(host);
    await Promise.resolve();

    expect(host.querySelector('[role="dialog"]')).toBeTruthy();
    expect(host.textContent).toContain("Settings");
    expect(client.getStack("modal").getSnapshot()).toHaveLength(1);
    expect(pending).toBeDefined();

    (host.querySelector('button[type="button"]') as HTMLButtonElement).click();
    await Promise.resolve();
    await updateComplete(host);

    await expect(pending!).resolves.toBe(true);
    await updateComplete(host);

    expect(host.querySelector('[role="dialog"]')).toBeNull();
    expect(client.getStack("modal").getSnapshot()).toHaveLength(0);

    provider.remove();
  });

  it("AppLayer controlled open/close", async () => {
    const client = new LayerClient();
    const onResolved = vi.fn();
    const { AppLayer } = createStackHook({
      stack: "modal",
    });

    const layerOpts = {
      key: ["modal", "settings"],
      component: ModalDialogEl,
      exitingDelay: 0,
    } satisfies Omit<
      AppLayerProps<{ title: string }, boolean>["options"],
      never
    >;

    class ControlledLayer extends LitElement {
      static properties = {
        open: { type: Boolean },
      };
      declare open: boolean;
      #layer?: InstanceType<typeof AppLayer>;

      constructor() {
        super();
        this.open = false;
      }

      createRenderRoot(): this {
        return this;
      }

      connectedCallback(): void {
        super.connectedCallback();
        this.#layer = new AppLayer(this, {
          options: layerOpts,
          open: this.open,
          payload: { title: "Controlled" },
          onResolved,
        });
      }

      updated(): void {
        if (this.#layer) {
          this.#layer.open = this.open;
        }
      }

      render() {
        return html`<button type="button" @click=${() => (this.open = true)}>
            Show
          </button>
          <button type="button" @click=${() => (this.open = false)}>
            Hide
          </button>`;
      }
    }
    customElements.define("test-lit-controlled", ControlledLayer);

    const provider = document.createElement("stack-provider") as StackProvider &
      HTMLElement;
    provider.client = client;
    const host = document.createElement("app-host") as AppHostElement &
      HTMLElement;
    host.stack = "modal";
    const controlled = document.createElement(
      "test-lit-controlled",
    ) as ControlledLayer & HTMLElement;
    provider.append(host, controlled);
    document.body.appendChild(provider);
    await updateComplete(provider);
    await updateComplete(host);

    (controlled.querySelectorAll("button")[0] as HTMLButtonElement).click();
    await updateComplete(host);
    await Promise.resolve();

    expect(host.querySelector('[role="dialog"]')).toBeTruthy();
    expect(host.textContent).toContain("Controlled");

    const confirmBtn = host.querySelector(
      "test-modal-dialog button",
    ) as HTMLButtonElement;
    expect(confirmBtn).toBeTruthy();
    confirmBtn.click();
    await Promise.resolve();
    await Promise.resolve();
    await updateComplete(host);

    expect(onResolved).toHaveBeenCalledWith(true);
    await updateComplete(host);

    expect(host.querySelector('[role="dialog"]')).toBeNull();

    provider.remove();
  });

  it("AppLayer dismisses when open flips true to false", async () => {
    const client = new LayerClient();
    const { AppLayer } = createStackHook({
      stack: "modal",
    });

    const layerOpts = {
      key: ["modal", "dismiss-test"],
      component: ModalDialogEl,
      exitingDelay: 0,
    };

    class ControlledLayer extends LitElement {
      static properties = {
        open: { type: Boolean },
      };
      declare open: boolean;
      #layer?: InstanceType<typeof AppLayer>;

      constructor() {
        super();
        this.open = false;
      }

      createRenderRoot(): this {
        return this;
      }

      connectedCallback(): void {
        super.connectedCallback();
        this.#layer = new AppLayer(this, {
          options: layerOpts,
          open: this.open,
          payload: { title: "Dismiss me" },
        });
      }

      updated(): void {
        if (this.#layer) {
          this.#layer.open = this.open;
        }
      }

      render() {
        return html`<button type="button" @click=${() => (this.open = true)}>
            Show
          </button>
          <button type="button" @click=${() => (this.open = false)}>
            Hide
          </button>`;
      }
    }
    customElements.define("test-lit-dismiss", ControlledLayer);

    const provider = document.createElement("stack-provider") as StackProvider &
      HTMLElement;
    provider.client = client;
    const host = document.createElement("app-host") as AppHostElement &
      HTMLElement;
    host.stack = "modal";
    const controlled = document.createElement(
      "test-lit-dismiss",
    ) as ControlledLayer & HTMLElement;
    provider.append(host, controlled);
    document.body.appendChild(provider);
    await updateComplete(provider);
    await updateComplete(host);

    (controlled.querySelectorAll("button")[0] as HTMLButtonElement).click();
    await updateComplete(host);
    await Promise.resolve();
    expect(host.querySelector('[role="dialog"]')).toBeTruthy();

    (controlled.querySelectorAll("button")[1] as HTMLButtonElement).click();
    await updateComplete(host);
    await Promise.resolve();

    expect(host.querySelector('[role="dialog"]')).toBeNull();

    provider.remove();
  });
});

describe("AppLayer — open() rejects", () => {
  let hostCount = 0;

  function setup(
    options: Partial<LayerOptions<{ title: string }, boolean>>,
    stackOptions?: StackOptions,
  ) {
    const client = new LayerClient();
    client.ensureStack("modal", stackOptions);
    const onResolved = vi.fn();
    const { AppLayer } = createStackHook({ client, stack: "modal" });
    const layerOpts: LayerOptions<{ title: string }, boolean> = {
      key: ["modal", "rejects"],
      component: ModalDialogEl,
      ...options,
    };
    class Host extends LitElement {
      static properties = { open: { type: Boolean }, tick: { type: Number } };
      declare open: boolean;
      declare tick: number;
      layer = new AppLayer(this, {
        options: layerOpts as AppLayerProps<unknown, unknown>["options"],
        open: false,
        payload: { title: "Controlled" },
        onResolved,
      });

      constructor() {
        super();
        this.open = false;
        this.tick = 0;
      }

      updated(): void {
        this.layer.open = this.open;
      }
    }
    const tag = `test-lit-rejects-${++hostCount}`;
    customElements.define(tag, Host);
    const host = document.createElement(tag) as Host;
    document.body.appendChild(host);
    const stack = client.getStack("modal");
    const setOpen = async (value: boolean) => {
      host.open = value;
      await updateComplete(host);
      await new Promise((r) => setTimeout(r, 0));
    };
    return { client, host, stack, onResolved, setOpen };
  }

  it("disconnecting closes only its own layer, not a live one with the same key", async () => {
    const { client, host, stack, setOpen } = setup({ exitingDelay: 50 });
    const answered = vi.fn();
    void client
      .open<{ title: string }, boolean>({
        stack: "modal",
        key: ["modal", "rejects"],
        payload: { title: "Other" },
        component: ModalDialogEl,
      })
      .then(answered);
    await setOpen(true);
    const phases = () =>
      stack
        .getSnapshot()
        .map((l) => `${(l.payload as { title: string }).title}:${l.phase}`);
    expect(phases()).toEqual(["Other:active", "Controlled:active"]);
    host.remove();
    await new Promise((r) => setTimeout(r, 0));
    expect(phases()).toEqual(["Other:active", "Controlled:dismissed"]);
    expect(answered).not.toHaveBeenCalled();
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
      component: ModalDialogEl,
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
      component: ModalDialogEl,
    });
    await setOpen(false);
    expect(stack.getSnapshot()).toHaveLength(1);
  });

  it("closing or disconnecting while it opens leaves no layer behind", async () => {
    for (const leave of ["close", "disconnect"]) {
      const { host, stack, setOpen } = setup({});
      const stop = stack.subscribe(() => {
        stop();
        if (leave === "close") host.layer.open = false;
        else host.remove();
      });
      host.layer.open = true;
      await new Promise((r) => setTimeout(r, 0));
      expect(stack.getSnapshot()).toHaveLength(0);
      if (leave === "close") await setOpen(false);
    }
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
    expect(onResolved.mock.calls).toEqual([]);

    await setOpen(true);
    expect(stack.getQueuedSnapshot()).toHaveLength(1);
    await stack.dismiss(stack.find(["first"])!, undefined);
    expect(stack.getSnapshot().map((l) => l.key)).toEqual([
      ["modal", "rejects"],
    ]);
  });

  it("unmounting while it waits takes it out of the queue", async () => {
    const { client, stack, host, setOpen } = setup(
      {},
      { scope: { strategy: "serial" } },
    );
    void client.open({ stack: "modal", key: ["first"], payload: 0 });
    await setOpen(true);
    host.remove();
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
      const { AppLayer } = createStackHook({ client, stack: "modal" });
      class Host extends LitElement {
        layers = ["a", "b"].map(
          (key) =>
            new AppLayer(this, {
              options: { key: [key], loadFn },
              open: true,
              payload: 1,
            }),
        );
      }
      const tag = `test-lit-two-${leave}`;
      customElements.define(tag, Host);
      const host = document.createElement(tag) as Host;
      document.body.appendChild(host);
      await tick();
      expect(stack.getSnapshot()).toHaveLength(1);
      expect(stack.getQueuedSnapshot()).toHaveLength(1);
      loadFn.mockClear();
      if (leave === "close")
        for (const layer of host.layers) layer.open = false;
      else host.remove();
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
      component: ModalDialogEl,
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
    expect(onResolved).toHaveBeenCalledTimes(1);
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

  it("after cancelAll, a re-render with open still true does not reopen", async () => {
    const { host, stack, setOpen } = setup({});
    await collectUnhandled(async () => {
      await setOpen(true);
      await stack.cancelAll();
    });
    host.tick += 1;
    await updateComplete(host);
    expect(stack.getSnapshot()).toHaveLength(0);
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
      const { AppLayer } = createStackHook({ client, stack: "modal" });
      class Host extends LitElement {
        a = this.show("a");
        b = this.show("b");
        show(id: string) {
          return new AppLayer(this, {
            options,
            open: true,
            payload: id,
            onResolved: (r) => onResolved(id, r),
          });
        }
      }
      const tag = `test-lit-share-${++hostCount}`;
      customElements.define(tag, Host);
      const host = document.createElement(tag) as Host;
      document.body.append(host);
      await wait(30);
      dirty = true;
      host[first].open = false;
      await wait(30);
      expect(stack.getSnapshot(), first).toHaveLength(1);
      expect(blocker, first).not.toHaveBeenCalled();
      dirty = false;
      host[last].open = false;
      await wait(30);
      expect(stack.getSnapshot(), first).toHaveLength(0);
      expect(onResolved.mock.calls, first).toEqual([]);
      host.remove();
    }
  });

  it("told to open while its host is removed, it opens once the host is back", async () => {
    const { host, stack } = setup({ upsert: true });
    await updateComplete(host);
    host.remove();
    host.layer.open = true;
    expect(stack.getSnapshot()).toHaveLength(0);
    document.body.append(host);
    expect(stack.getSnapshot()).toHaveLength(1);
    host.remove();
    await new Promise((r) => setTimeout(r, 0));
    expect(stack.getSnapshot()).toHaveLength(0);
  });

  it("a new host that takes the place of the old one keeps its layer", async () => {
    for (const newFirst of [true, false])
      for (const answer of [undefined, () => true, () => false]) {
        const client = new LayerClient();
        const stack = client.getStack("modal");
        const blocker = vi.fn(answer);
        if (answer) stack.addBlocker(blocker);
        const { AppLayer } = createStackHook({ client, stack: "modal" });
        const seen: unknown[] = [];
        class Host extends LitElement {
          name = "old";
          layer = new AppLayer(this, {
            options: { key: ["k"], upsert: true },
            open: true,
            payload: 1,
            onResolved: (r) => seen.push([this.name, r]),
          });
        }
        const tag = `test-lit-swap-${++hostCount}`;
        customElements.define(tag, Host);
        const [old, next] = [0, 1].map(
          () => document.createElement(tag) as Host,
        ) as [Host, Host];
        next.name = "new";
        document.body.append(old);
        await updateComplete(old);
        if (newFirst) document.body.append(next);
        old.remove();
        if (!newFirst) document.body.append(next);
        await new Promise((r) => setTimeout(r, 5));
        expect(blocker).not.toHaveBeenCalled();
        const live = stack.getSnapshot();
        expect(live).toHaveLength(1);
        const layer = stack.getLayer(live[0]!.id)!;
        await stack.dismiss(layer, "yes" as never, { force: true });
        await new Promise((r) => setTimeout(r, 0));
        expect(seen).toEqual([["new", "yes"]]);
        next.remove();
      }
  });

  it("moving the host asks no blocker, and a waiting layer still appears", async () => {
    for (const removeFirst of [true, false])
      for (const upsert of [true, false])
        for (const answer of [
          () => true,
          () => new Promise<boolean>((r) => setTimeout(() => r(true), 5)),
        ]) {
          const { client, host, stack, onResolved, setOpen } = setup(
            { upsert },
            { scope: { strategy: "serial" } },
          );
          void client.open({ stack: "modal", key: ["first"], payload: 0 });
          await setOpen(true);
          const blocker = vi.fn(answer);
          const stop = stack.addBlocker(blocker);
          const target = document.createElement("div");
          document.body.appendChild(target);
          if (removeFirst) host.remove();
          target.append(host);
          await new Promise((r) => setTimeout(r, 10));
          expect(blocker).not.toHaveBeenCalled();
          stop();
          await stack.dismiss(stack.find(["first"])!, undefined);
          expect(stack.getSnapshot().map((l) => l.key)).toEqual([
            ["modal", "rejects"],
          ]);
          expect(onResolved).not.toHaveBeenCalled();

          host.remove();
          await new Promise((r) => setTimeout(r, 0));
          expect(stack.getSnapshot()).toHaveLength(0);
        }
  });

  it("moving the host under another provider moves the layer to that client", async () => {
    const { AppLayer } = createStackHook({ stack: "modal" });
    class Host extends LitElement {
      layer = new AppLayer(this, {
        options: { key: ["moves"], upsert: true },
        open: true,
        payload: 1,
      });
    }
    customElements.define("test-lit-moves", Host);
    const host = document.createElement("test-lit-moves");
    const clients = [new LayerClient(), new LayerClient()];
    const providers = clients.map((client) => {
      const provider = document.createElement(
        "stack-provider",
      ) as StackProvider;
      provider.client = client;
      document.body.appendChild(provider);
      return provider;
    });
    const open = () =>
      clients.map((c) => c.getStack("modal").getSnapshot().length);
    for (const [to, expected] of [
      [0, [1, 0]],
      [1, [0, 1]],
      [1, [0, 1]],
    ] as const) {
      providers[to]!.append(host);
      await new Promise((r) => setTimeout(r, 0));
      expect(open()).toEqual(expected);
    }
    host.remove();
    await new Promise((r) => setTimeout(r, 0));
    expect(open()).toEqual([0, 0]);
  });

  it("a changed payload counts the next time it opens; closed from outside, onResolved gets undefined", async () => {
    const { client, host, stack, onResolved, setOpen } = setup({});
    await setOpen(true);
    host.layer.payload = { title: "Next" };
    await new Promise((r) => setTimeout(r, 0));
    const title = () =>
      stack.getSnapshot().map((l) => (l.payload as { title: string }).title);
    expect(title()).toEqual(["Controlled"]);
    await client.dismissAll("modal");
    await new Promise((r) => setTimeout(r, 0));
    expect(onResolved.mock.calls).toEqual([[undefined]]);

    await setOpen(false);
    await setOpen(true);
    expect(title()).toEqual(["Next"]);
    host.remove();
  });

  it("moving the host keeps the layer it opens on reconnect", async () => {
    const { host, stack, setOpen } = setup({ exitingDelay: 0 });
    await setOpen(true);
    const before = stack.getSnapshot()[0]?.id;
    const target = document.createElement("div");
    document.body.appendChild(target);
    target.append(host);
    await new Promise((r) => setTimeout(r, 0));
    expect(stack.getSnapshot()).toHaveLength(1);
    expect(stack.getSnapshot()[0]?.id).not.toBe(before);
  });
});

describe("AppLayer — an open counts once", () => {
  let hostCount = 0;
  const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));

  /** A host that assigns `.open` on every render. */
  function setup(
    options: Partial<LayerOptions<number, string>> = {},
    {
      watches = false,
      stackOptions = undefined as StackOptions | undefined,
    } = {},
  ) {
    const client = new LayerClient();
    const stack = client.ensureStack("modal", stackOptions);
    const { AppLayer, useAppStack } = createStackHook({
      client,
      stack: "modal",
    });
    const onResolved = vi.fn();
    class Host extends LitElement {
      static properties = { open: { type: Boolean } };
      declare open: boolean;
      app = watches ? useAppStack(this) : undefined;
      layer = new AppLayer(this, {
        options: { key: ["k"], ...options } as AppLayerProps<
          unknown,
          unknown
        >["options"],
        open: false,
        payload: 1,
        onResolved,
      });
      updated(): void {
        this.layer.open = this.open;
      }
    }
    const tag = `test-lit-once-${++hostCount}`;
    customElements.define(tag, Host);
    const host = document.createElement(tag) as Host;
    document.body.append(host);
    const setOpen = async (value: boolean) => {
      host.open = value;
      await wait(5);
    };
    const render = async () => {
      host.requestUpdate();
      await wait(5);
    };
    /** Takes the host out of the page and puts it somewhere else at once. */
    const move = () => {
      const target = document.createElement("div");
      document.body.append(target);
      target.append(host);
    };
    const top = () => stack.getLayer(stack.getSnapshot()[0]!.id)!;
    const answer = (response: string) =>
      stack.dismiss(top() as never, response as never);
    const count = () => stack.getSnapshot().length;
    return {
      ...{ client, stack, host, onResolved },
      ...{ setOpen, render, move, top, answer, count },
    };
  }

  /** After the layer is gone: closed until `open` was false. */
  async function staysClosed(t: ReturnType<typeof setup>): Promise<void> {
    await wait(5);
    expect(t.count()).toBe(0);
    await t.render();
    expect(t.count()).toBe(0);
    t.move();
    await wait(5);
    expect(t.count()).toBe(0);
    await t.setOpen(false);
    expect(t.count()).toBe(0);
    await t.setOpen(true);
    expect(t.count()).toBe(1);
    t.host.remove();
    await wait(5);
    expect(t.count()).toBe(0);
  }

  it("an answered layer stays closed until open was false", async () => {
    for (const watches of [false, true]) {
      const t = setup({}, { watches });
      await t.setOpen(true);
      await t.answer("yes");
      await staysClosed(t);
      expect(t.onResolved.mock.calls).toEqual([["yes"]]);
    }
  });

  it("the host moves in the same moment as the answer: heard once, and closed", async () => {
    const t = setup();
    await t.setOpen(true);
    void t.stack.dismiss(t.top() as never, "yes" as never, { force: true });
    t.move();
    await staysClosed(t);
    expect(t.onResolved.mock.calls).toEqual([["yes"]]);
  });

  it("an answered layer that is still leaving when the host moves is not opened again", async () => {
    const t = setup({ exitingDelay: 60_000 });
    await t.setOpen(true);
    const layer = t.top();
    void t.answer("yes");
    await wait(5);
    t.move();
    await t.render();
    expect(t.stack.getSnapshot().map((l) => l.phase)).toEqual(["dismissed"]);
    t.stack.settle(layer);
    expect(t.count()).toBe(0);
    expect(t.onResolved.mock.calls).toEqual([["yes"]]);
    t.host.remove();
  });

  it("an open layer is open again after a move, and its answer is heard once", async () => {
    for (const upsert of [false, true]) {
      const t = setup({ upsert });
      await t.setOpen(true);
      t.move();
      await wait(5);
      expect(t.stack.getSnapshot().map((l) => l.phase)).toEqual(["active"]);
      expect(t.onResolved).not.toHaveBeenCalled();
      await t.answer("yes");
      await staysClosed(t);
      expect(t.onResolved.mock.calls).toEqual([["yes"]]);
    }
  });

  it("an answer in the moment in which open turns false is heard once", async () => {
    for (const asks of [false, true])
      for (const answerFirst of [true, false]) {
        const t = setup();
        if (asks) t.stack.addBlocker(async () => true);
        await t.setOpen(true);
        if (answerFirst) void t.answer("yes");
        t.host.open = false;
        t.host.layer.open = false;
        if (!answerFirst) void t.answer("yes");
        await staysClosed(t);
        // Whoever closes first decides, and its own close is no answer.
        expect(t.onResolved.mock.calls).toEqual(answerFirst ? [["yes"]] : []);
      }
  });

  it("the host moves while a blocker decides about the answer: heard once, and closed", async () => {
    for (const upsert of [false, true]) {
      const t = setup({ upsert });
      let decide!: (allow: boolean) => void;
      const gate = new Promise<boolean>((r) => {
        decide = r;
      });
      await t.setOpen(true);
      const stop = t.stack.addBlocker(() => gate);
      void t.answer("yes");
      await wait(5);
      t.move();
      await wait(5);
      expect(t.count()).toBe(1);
      stop();
      decide(true);
      await staysClosed(t);
      expect(t.onResolved.mock.calls).toEqual([["yes"]]);
    }
  });

  it("the host moves while a blocker decides, and the answer is refused: it stays open", async () => {
    const t = setup();
    let decide!: (allow: boolean) => void;
    await t.setOpen(true);
    const stop = t.stack.addBlocker(() => new Promise((r) => (decide = r)));
    void t.answer("yes");
    await wait(5);
    t.move();
    await wait(5);
    stop();
    decide(false);
    await wait(5);
    expect(t.count()).toBe(1);
    expect(t.onResolved).not.toHaveBeenCalled();
    await t.answer("later");
    await staysClosed(t);
    expect(t.onResolved.mock.calls).toEqual([["later"]]);
  });

  it("open goes true, false, true at once: a new layer, also after an answer", async () => {
    for (const answered of [false, true]) {
      const t = setup();
      await t.setOpen(true);
      const { id } = t.top();
      if (answered) await t.answer("yes");
      await wait(5);
      t.host.layer.open = false;
      t.host.layer.open = true;
      await wait(5);
      expect(t.count()).toBe(1);
      expect(t.top().id).not.toBe(id);
      expect(t.onResolved.mock.calls).toEqual(answered ? [["yes"]] : []);
      t.host.remove();
    }
  });

  it("open goes true, false, true within one update: nothing has changed", async () => {
    const t = setup();
    await t.setOpen(true);
    await t.answer("yes");
    await wait(5);
    t.host.open = false;
    await t.setOpen(true);
    expect(t.count()).toBe(0);
    t.host.remove();
  });

  it("a load that fails and takes the layer away is not tried again by a render or a move", async () => {
    const loadFn = vi.fn((): Promise<number> => Promise.reject(new Error("x")));
    const t = setup(
      { loadFn },
      {
        stackOptions: { scope: { strategy: "serial", onLoadError: "advance" } },
      },
    );
    await collectUnhandled(() => t.setOpen(true));
    loadFn.mockResolvedValue(1);
    await staysClosed(t);
    expect(loadFn).toHaveBeenCalledTimes(2);
    expect(t.onResolved).not.toHaveBeenCalled();
  });

  it("a failed load that stays: a render keeps it, its answer is heard, then it is closed", async () => {
    const loadFn = vi
      .fn((): Promise<number> => Promise.resolve(1))
      .mockRejectedValueOnce(new Error("x"));
    const t = setup({ loadFn });
    await collectUnhandled(() => t.setOpen(true));
    await t.render();
    expect(t.stack.getSnapshot().map((l) => l.phase)).toEqual(["error"]);
    await t.answer("later");
    await staysClosed(t);
    expect(loadFn).toHaveBeenCalledTimes(2);
  });

  it("a shared layer: its answer closes it for both, letting go closes it for one", async () => {
    const t = setup({ upsert: true });
    const { AppLayer } = createStackHook({ client: t.client, stack: "modal" });
    const heard = vi.fn();
    const other = new AppLayer(t.host, {
      options: { key: ["k"], upsert: true },
      open: true,
      payload: 2,
      onResolved: heard,
    });
    await t.setOpen(true);
    expect(t.count()).toBe(1);
    await t.setOpen(false);
    expect(t.count()).toBe(1);
    await t.setOpen(true);
    await t.answer("yes");
    other.open = true;
    await staysClosed(t);
    expect(t.onResolved.mock.calls).toEqual([["yes"]]);
    expect(heard.mock.calls).toEqual([["yes"]]);
  });

  it("after cancelAll it stays closed until open was false", async () => {
    const t = setup();
    await t.setOpen(true);
    await t.stack.cancelAll();
    await staysClosed(t);
    expect(t.onResolved).not.toHaveBeenCalled();
  });
});
