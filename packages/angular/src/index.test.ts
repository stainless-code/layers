import { beforeAll, describe, expect, it, mock } from "bun:test";

// Minimal Angular signals stub — signal() + effect() without an injection
// context. effect() runs immediately; DestroyRef collects the cleanups.
const cleanups: Array<() => void> = [];
const injectionRegistry = new Map<unknown, unknown>();

class InjectionToken<_T> {
  constructor(public readonly description: string) {}
}

class DestroyRef {}
/** What Angular's reflection says about the component under test. */
let mirror: { inputs: Array<{ templateName: string }> } | null = null;
class ViewContainerRef {}

mock.module("@angular/core", () => ({
  InjectionToken,
  DestroyRef,
  ViewContainerRef,
  untracked: <T>(fn: () => T): T => fn(),
  reflectComponentType: () => mirror,
  inject: <T>(token: InjectionToken<T>): T => {
    if ((token as unknown) === DestroyRef) {
      return { onDestroy: (fn: () => void) => cleanups.push(fn) } as T;
    }
    if (!injectionRegistry.has(token)) {
      throw new Error(`No provider for ${token.description}`);
    }
    return injectionRegistry.get(token) as T;
  },
  signal: <T>(initial: T) => {
    let value = initial;
    const sig = Object.assign(() => value, {
      set(v: T) {
        value = v;
      },
      update(fn: (prev: T) => T) {
        value = fn(value);
      },
      asReadonly() {
        return sig;
      },
    });
    return sig;
  },
  computed: <T>(fn: () => T) => {
    const sig = Object.assign(() => fn(), {
      asReadonly() {
        return sig;
      },
    });
    return sig;
  },
  effect: (fn: () => void) => fn(),
}));

let injectLayer: typeof import("./index").injectLayer;
let injectLayerState: typeof import("./index").injectLayerState;
let injectQueuedStack: typeof import("./index").injectQueuedStack;
let injectLayerQueuedState: typeof import("./index").injectLayerQueuedState;
let injectStack: typeof import("./index").injectStack;
let useStack: typeof import("./index").useStack;
let LAYER_CLIENT: typeof import("./index").LAYER_CLIENT;
let provideLayerClient: typeof import("./index").provideLayerClient;
let useLayerClient: typeof import("./index").useLayerClient;
let LayerClient: typeof import("@stainless-code/layers").LayerClient;
let layerOptions: typeof import("@stainless-code/layers").layerOptions;

beforeAll(async () => {
  ({
    injectLayer,
    injectLayerState,
    injectQueuedStack,
    injectLayerQueuedState,
    injectStack,
    useStack,
    LAYER_CLIENT,
    provideLayerClient,
    useLayerClient,
  } = await import("./index"));
  ({ LayerClient, layerOptions } = await import("@stainless-code/layers"));
});

function runCleanups() {
  for (const cleanup of cleanups.splice(0)) {
    cleanup();
  }
}

describe("useStack (angular)", () => {
  it("returns a signal that mirrors the stack", () => {
    const client = new LayerClient();
    const stack = useStack({ stack: "confirm" }, client);
    expect(stack()).toEqual([]);
    client.open({ key: ["a"], payload: 1, stack: "confirm" });
    expect(stack()).toHaveLength(1);
    expect(stack()[0]?.payload).toBe(1);
  });

  it("with select returns the selected slice", () => {
    const client = new LayerClient();
    const stack = useStack(
      { stack: "confirm", select: (states) => states.length },
      client,
    );
    expect(stack()).toBe(0);
    client.open({ key: ["a"], payload: 1, stack: "confirm" });
    expect(stack()).toBe(1);
  });

  it("injectStack is an alias of useStack", () => {
    const client = new LayerClient();
    const stack = injectStack({ stack: "confirm" }, client);
    expect(stack()).toEqual([]);
    client.open({ key: ["a"], payload: 1, stack: "confirm" });
    expect(stack()).toHaveLength(1);
  });

  it("injectLayerState returns matching mounted layers as an array", () => {
    const client = new LayerClient();
    const layer = injectLayerState({ key: ["a"], stack: "confirm" }, client);
    expect(layer()).toEqual([]);
    client.open({ key: ["a"], payload: 1, stack: "confirm" });
    expect(layer()).toHaveLength(1);
    expect(layer()[0]?.payload).toBe(1);
    expect(layer()[0]?.key).toEqual(["a"]);
  });

  it("injectQueuedStack mirrors queued snapshot", () => {
    const client = new LayerClient({
      defaultStackOptions: {
        confirm: { scope: { strategy: "serial" } },
      },
    });
    const queued = injectQueuedStack(
      { stack: "confirm", select: (s) => s.length },
      client,
    );
    expect(queued()).toBe(0);
    void client.open({ key: ["a"], payload: 1, stack: "confirm" });
    void client.open({ key: ["b"], payload: 2, stack: "confirm" });
    expect(queued()).toBe(1);
  });

  it("injectLayerQueuedState filters queued layers by key", () => {
    const client = new LayerClient({
      defaultStackOptions: {
        confirm: { scope: { strategy: "serial" } },
      },
    });
    const queued = injectLayerQueuedState(
      { key: ["a"], stack: "confirm", select: (s) => s.length },
      client,
    );
    void client.open({ key: ["a"], payload: 1, stack: "confirm" });
    void client.open({ key: ["a"], payload: 2, stack: "confirm" });
    expect(queued()).toBe(1);
  });

  it("injectLayer wires createLayer with reactive state/queued/top", () => {
    const client = new LayerClient();
    const opts = layerOptions<{ n: number }, boolean>({
      key: ["wired"],
      stack: "confirm",
    });
    const handle = injectLayer(opts, client);
    expect(handle.state()).toEqual([]);
    expect(handle.queued()).toEqual([]);
    expect(handle.top()).toBeNull();
    expect(handle.current).toBeNull();
    void handle.open({ n: 1 });
    expect(handle.state()).toHaveLength(1);
    expect(handle.top()?.payload).toEqual({ n: 1 });
    expect(handle.current).not.toBeNull();
  });

  it("cleans up the subscription on context destroy", () => {
    const client = new LayerClient();
    useStack({ stack: "confirm" }, client);
    expect(client.getStack("confirm").size).toBe(1);
    runCleanups();
    expect(client.getStack("confirm").size).toBe(0);
  });

  it("without client resolves from DI and mirrors the stack", () => {
    const client = new LayerClient();
    injectionRegistry.set(LAYER_CLIENT, client);
    const stack = useStack({ stack: "confirm" });
    expect(stack()).toEqual([]);
    client.open({ key: ["a"], payload: 1, stack: "confirm" });
    expect(stack()).toHaveLength(1);
    expect(stack()[0]?.payload).toBe(1);
  });

  it("injectLayerState without client resolves from DI", () => {
    const client = new LayerClient();
    injectionRegistry.set(LAYER_CLIENT, client);
    const layer = injectLayerState({ key: ["a"], stack: "confirm" });
    expect(layer()).toEqual([]);
    client.open({ key: ["a"], payload: 1, stack: "confirm" });
    expect(layer()).toHaveLength(1);
    expect(layer()[0]?.payload).toBe(1);
  });
});

describe("renderStack (angular)", () => {
  it("gives every prop when it cannot tell which inputs a component has", async () => {
    const { renderStack } = await import("./index");
    const payloadOnly = { inputs: [{ templateName: "payload" }] };
    const all = 8;
    for (const [ɵcmp, reflected, expected] of [
      [{}, payloadOnly, 1],
      [undefined, payloadOnly, all],
      [{}, null, all],
      [{ hostDirectives: [{}] }, payloadOnly, all],
    ] as const) {
      mirror = reflected as typeof mirror;
      const client = new LayerClient();
      injectionRegistry.set(LAYER_CLIENT, client);
      const component = Object.assign(class {}, ɵcmp && { ɵcmp });
      void client.open({ key: ["k"], payload: 1, component });
      const set = new Set<string>();
      const ref = {
        setInput: (name: string) => set.add(name),
        destroy: () => {},
      };
      renderStack({ createComponent: () => ref } as never);
      expect(set.size).toBe(expected);
    }
  });
});

describe("useLayerGroup (angular)", () => {
  it("scope and gcTime take effect", async () => {
    const { LAYER_CLIENT, useLayerGroup } = await import("./index");
    const client = new LayerClient();
    injectionRegistry.set(LAYER_CLIENT, client);
    injectionRegistry.set(DestroyRef, { onDestroy: () => {} });
    const group = useLayerGroup({ stackId: "p", layerId: "1" } as never, {
      scope: { strategy: "serial" },
      gcTime: 10_000,
    });
    const stack = client.getStack(group.stackId);
    for (const n of [1, 2]) void group.open({ key: ["c"], payload: n });
    expect(stack.options.gcTime).toBe(10_000);
    expect(stack.getSnapshot().map((l) => l.payload)).toEqual([1]);
    expect(stack.getQueuedSnapshot().map((l) => l.payload)).toEqual([2]);
    injectionRegistry.clear();
  });
});

describe("provideLayerClient (angular)", () => {
  it("defines LAYER_CLIENT injection token", () => {
    expect(LAYER_CLIENT).toBeDefined();
  });

  it("returns a provider for LAYER_CLIENT whose factory yields the given client", () => {
    const client = new LayerClient();
    const provider = provideLayerClient(client);
    expect(provider.provide).toBe(LAYER_CLIENT);
    expect(provider.useFactory?.()).toBe(client);
  });

  it("factory creates a new LayerClient when client is omitted", () => {
    const provider = provideLayerClient();
    const created = provider.useFactory?.();
    expect(created).toBeInstanceOf(LayerClient);
  });

  it("useLayerClient injects the registered client", () => {
    const client = new LayerClient();
    injectionRegistry.set(LAYER_CLIENT, client);
    expect(useLayerClient()).toBe(client);
  });
});
