import type {
  DataTag,
  DefaultLayerError,
  ErrorOf,
  InferValidatorOutput,
  Layer,
  LayerCallContext,
  LayerComponentProps,
  LayerGroupOptions,
  LayerHandle,
  LayerKey,
  LayerOptions,
  LayerStack,
  LayerState,
  OmitKeyof,
  OpenLayerOptions,
  OwnerStack,
  ResponseOf,
  ValidatedLayerHandle,
  Validator,
} from "@stainless-code/layers";
import {
  childStackId,
  createCallContext,
  createLayer,
  createLayerGroup,
  isLayerCancelledError,
  keySignature,
  ownerStack,
  shallowArrayEqual,
  LayerClient,
} from "@stainless-code/layers";
import {
  createComponent,
  createContext,
  createEffect,
  createMemo,
  createSignal,
  For,
  from,
  on,
  onCleanup,
  untrack,
  useContext,
} from "solid-js";
import type { Accessor, Component, JSX } from "solid-js";
import { Dynamic, isServer } from "solid-js/web";

export * from "@stainless-code/layers";

/** Provides a {@link LayerClient} to a Solid component tree. */
export const LayerClientContext = createContext<LayerClient>();

/** Reads the nearest {@link LayerClient} from Solid context. */
export function useLayerClient(): LayerClient {
  const c = useContext(LayerClientContext);
  if (!c) {
    throw new Error(
      "[layers/solid] No LayerClient in context — wrap your tree with <LayerClientContext.Provider value={client}>.",
    );
  }
  return c;
}

/** During development: somebody may draw `stack`, so the core doesn't warn that nobody does. */
function mayDraw(stack: LayerStack): void {
  Object.assign(stack, { [Symbol.for("@stainless-code/layers/drawn")]: true });
}

function defaultSelector(states: LayerState[]): LayerState[] {
  return states;
}

type NoValidateOptions<Opts> = Opts extends { validate: Validator<unknown> }
  ? never
  : Opts;

export interface UseStackOptions<T = LayerState[]> {
  stack?: string;
  select?: (states: LayerState[]) => T;
  compare?: (a: T, b: T) => boolean;
}

export interface UseLayerStateOptions<
  Key extends LayerKey,
  P = unknown,
  D = unknown,
  U = LayerState<P, ResponseOf<Key>, ErrorOf<Key>, D>[],
> {
  key: Key;
  stack?: string;
  select?: (states: LayerState<P, ResponseOf<Key>, ErrorOf<Key>, D>[]) => U;
  compare?: (a: U, b: U) => boolean;
}

export type WiredLayerHandle<
  P,
  R,
  E = DefaultLayerError,
  D = unknown,
  RP = unknown,
> = LayerHandle<P, R, E, D, RP> & {
  state: Accessor<LayerState<P, R, E, D>[]>;
  queued: Accessor<LayerState<P, R, E, D>[]>;
  top: Accessor<LayerState<P, R, E, D> | null>;
};

export type WiredValidatedLayerHandle<
  V extends Validator<unknown>,
  R,
  E = DefaultLayerError,
  D = unknown,
  RP = unknown,
> = ValidatedLayerHandle<V, R, E, D, RP> & {
  state: Accessor<LayerState<InferValidatorOutput<V>, R, E, D>[]>;
  queued: Accessor<LayerState<InferValidatorOutput<V>, R, E, D>[]>;
  top: Accessor<LayerState<InferValidatorOutput<V>, R, E, D> | null>;
};

/**
 * Shared snapshot subscription primitive for mounted and queued stack hooks.
 *
 * Selector output is memoized against the stable snapshot reference so
 * subscribers do not churn object or array selections.
 */
function snapshotFrom<T>(
  stack: LayerStack,
  getSource: () => LayerState[],
  select: (states: LayerState[]) => T,
  compare: (a: T, b: T) => boolean,
): Accessor<T> {
  return from<T>((set) => {
    let cache: { base: LayerState[]; value: T } | null = null;

    // Memoize the selected value against the stable base snapshot ref: return the
    // cached selection while the base is unchanged, and keep the old ref when a
    // new selection is `compare`-equal — so object/array selectors don't churn.
    const runSelect = (base: LayerState[]): T => {
      const prev = cache;
      if (prev && prev.base === base) return prev.value;
      const next = select(base);
      if (prev && compare(prev.value, next)) {
        cache = { base, value: prev.value };
        return prev.value;
      }
      cache = { base, value: next };
      return next;
    };

    const push = () => {
      const prev = cache?.value;
      const next = runSelect(getSource());
      if (prev === undefined || !compare(prev, next)) {
        set(() => next);
      }
    };
    const unsubscribe = stack.subscribe(push);
    push(); // pull-model: no initial notification, so read it ourselves
    return unsubscribe;
  }) as Accessor<T>;
}

/** Subscribe to a selected slice of a stack's mounted snapshot. */
export function useStack<T = LayerState[]>(
  opts: UseStackOptions<T> = {},
  client?: LayerClient,
): Accessor<T> {
  const resolved = client ?? useLayerClient();
  const stack = resolved.getStack(opts.stack ?? "default");
  const select =
    opts.select ?? (defaultSelector as unknown as (states: LayerState[]) => T);
  const compare = opts.compare ?? Object.is;
  try {
    if (process.env.NODE_ENV !== "production" && !opts.select) mayDraw(stack);
  } catch {}
  return snapshotFrom(stack, () => stack.getSnapshot(), select, compare);
}

/** Subscribe to a selected slice of a stack's queued snapshot. */
export function useQueuedStack<T = LayerState[]>(
  opts: UseStackOptions<T> = {},
  client?: LayerClient,
): Accessor<T> {
  const resolved = client ?? useLayerClient();
  const stack = resolved.getStack(opts.stack ?? "default");
  const select =
    opts.select ?? (defaultSelector as unknown as (states: LayerState[]) => T);
  const compare = opts.compare ?? Object.is;
  return snapshotFrom(stack, () => stack.getQueuedSnapshot(), select, compare);
}

/**
 * Observe all mounted layers matching a key.
 *
 * A {@link DataTag} key infers its response and error types.
 */
export function useLayerState<
  Key extends LayerKey,
  P = unknown,
  D = unknown,
  U = LayerState<P, ResponseOf<Key>, ErrorOf<Key>, D>[],
>(opts: UseLayerStateOptions<Key, P, D, U>, client?: LayerClient): Accessor<U> {
  const sig = keySignature(opts.key);
  return useStack<U>(
    {
      stack: opts.stack,
      select: (states) => {
        const filtered = states.filter(
          (s) => keySignature(s.key) === sig,
        ) as LayerState<P, ResponseOf<Key>, ErrorOf<Key>, D>[];
        return opts.select ? opts.select(filtered) : (filtered as unknown as U);
      },
      compare: opts.compare ?? (shallowArrayEqual as (a: U, b: U) => boolean),
    },
    client,
  );
}

/** Observe all queued layers matching a key. */
export function useLayerQueuedState<
  Key extends LayerKey,
  P = unknown,
  D = unknown,
  U = LayerState<P, ResponseOf<Key>, ErrorOf<Key>, D>[],
>(opts: UseLayerStateOptions<Key, P, D, U>, client?: LayerClient): Accessor<U> {
  const sig = keySignature(opts.key);
  return useQueuedStack<U>(
    {
      stack: opts.stack,
      select: (states) => {
        const filtered = states.filter(
          (s) => keySignature(s.key) === sig,
        ) as LayerState<P, ResponseOf<Key>, ErrorOf<Key>, D>[];
        return opts.select ? opts.select(filtered) : (filtered as unknown as U);
      },
      compare: opts.compare ?? (shallowArrayEqual as (a: U, b: U) => boolean),
    },
    client,
  );
}

function useLayerImpl<P, R, E = DefaultLayerError, D = unknown, RP = unknown>(
  options: LayerOptions<P, R, E, D, RP> & { key: LayerKey },
  client?: LayerClient,
): WiredLayerHandle<P, R, E, D, RP> {
  const resolved = client ?? useLayerClient();
  const stackId = options.stack ?? "default";
  const sig = keySignature(options.key);
  const selectByKey = (states: LayerState[]) =>
    states.filter((s) => keySignature(s.key) === sig) as LayerState<
      P,
      R,
      E,
      D
    >[];
  const state = useStack<LayerState<P, R, E, D>[]>(
    { stack: stackId, select: selectByKey, compare: shallowArrayEqual },
    resolved,
  );
  const queued = useQueuedStack<LayerState<P, R, E, D>[]>(
    { stack: stackId, select: selectByKey, compare: shallowArrayEqual },
    resolved,
  );
  const top = createMemo(() => state().at(-1) ?? null);
  const handle = createMemo(() => createLayer(options, resolved));
  return {
    get open() {
      return handle().open;
    },
    get upsert() {
      return handle().upsert;
    },
    get dismiss() {
      return handle().dismiss;
    },
    get update() {
      return handle().update;
    },
    get cancelQueued() {
      return handle().cancelQueued;
    },
    get client() {
      return handle().client;
    },
    get stack() {
      return handle().stack;
    },
    get options() {
      return handle().options;
    },
    get current() {
      return handle().current;
    },
    state,
    queued,
    top,
  };
}

/** Wired handle: `createLayer` + reactive `state`/`queued`/`top`. */
export function useLayer<
  V extends Validator<unknown>,
  R,
  E = DefaultLayerError,
  D = unknown,
  RP = unknown,
>(
  options: LayerOptions<InferValidatorOutput<V>, R, E, D, RP> & {
    key: LayerKey;
    validate: V;
  },
  client?: LayerClient,
): WiredValidatedLayerHandle<V, R, E, D, RP>;

export function useLayer<
  P,
  R,
  E = DefaultLayerError,
  D = unknown,
  RP = unknown,
>(
  options: NoValidateOptions<LayerOptions<P, R, E, D, RP> & { key: LayerKey }>,
  client?: LayerClient,
): WiredLayerHandle<P, R, E, D, RP>;

export function useLayer<
  P,
  R,
  E = DefaultLayerError,
  D = unknown,
  RP = unknown,
>(
  options: LayerOptions<P, R, E, D, RP> & { key: LayerKey },
  client?: LayerClient,
): WiredLayerHandle<P, R, E, D, RP> {
  return useLayerImpl(options, client);
}

/** Solid-idiomatic alias for {@link useStack}. */
export const createStack = useStack;

/** Solid-idiomatic alias for {@link useLayerState}. */
export const createLayerState = useLayerState;

/** Solid-idiomatic alias for {@link useQueuedStack}. */
export const createQueuedStack = useQueuedStack;

/** Solid-idiomatic alias for {@link useLayerQueuedState}. */
export const createLayerQueuedState = useLayerQueuedState;

type AnyComponent = Component<LayerComponentProps<never, never, never, never>>;

export interface StackHandles {
  states: Accessor<LayerState[]>;
  getCall: (state: LayerState) => LayerCallContext<unknown, unknown>;
}

/** Return the states and call contexts needed to render a stack headlessly. */
export function useStackHandles(
  stack = "default",
  rootProps?: unknown,
): StackHandles {
  const client = useLayerClient();
  const stk = client.getStack(stack);
  const states = useStack({ stack });
  const getCall = (
    state: LayerState,
  ): LayerCallContext<unknown, unknown, unknown> =>
    createCallContext(
      stk,
      stk.getLayer(state.id)!,
      state,
      rootProps,
    ) as LayerCallContext<unknown, unknown, unknown>;
  return { states, getCall };
}

/** Render every active layer in a stack with its registered component. */
export function StackOutlet(props: {
  stack?: string;
  rootProps?: unknown;
}): JSX.Element {
  const client = useLayerClient();
  const stackId = props.stack ?? "default";
  const stk = client.getStack(stackId);
  const { states, getCall } = useStackHandles(stackId, props.rootProps);
  return createComponent(For, {
    get each() {
      return states().map((s) => s.id);
    },
    children: (id: string) => {
      // Runs once per id (For keys by primitive id). Capture the component
      // statically so `Dynamic` never recreates the instance; only the prop
      // getters below are reactive, so state changes update props in place.
      const initial = states().find((s) => s.id === id);
      const layer = stk.getLayer(id);
      const component = layer?.component as AnyComponent | undefined;
      if (!component) {
        if (process.env.NODE_ENV !== "production") {
          console.warn(
            `[layers/solid] No component for layer ${id} (key ${JSON.stringify(initial?.key)}); StackOutlet renders nothing. Provide a \`component\` or use useStackHandles.`,
          );
        }
        return null;
      }
      const state = createMemo(() => states().find((s) => s.id === id));
      const st = (): LayerState => state() ?? initial!;
      return createComponent(Dynamic, {
        component,
        get call() {
          return getCall(st()) as never;
        },
        get payload() {
          return st().payload as never;
        },
        get data() {
          return st().data as never;
        },
        get error() {
          return st().error as never;
        },
        get phase() {
          return st().phase;
        },
        get transition() {
          return st().transition;
        },
        get actionStatus() {
          return st().actionStatus;
        },
        get dismissing() {
          return st().dismissing;
        },
      });
    },
  });
}

/** Render a selected stack value through a render prop. */
export function StackSubscribe<T>(props: {
  stack?: string;
  selector: (states: LayerState[]) => T;
  children: (value: Accessor<T>) => JSX.Element;
}): JSX.Element {
  const value = useStack({ stack: props.stack, select: props.selector });
  // It may draw what its selector gives it.
  try {
    if (process.env.NODE_ENV !== "production")
      mayDraw(useLayerClient().getStack(props.stack ?? "default"));
  } catch {}
  return props.children(value);
}

export interface MutationRun<R> {
  /** On success, end the layer with `response`; on failure, leave it open and rethrow. */
  orEnd: (response: R) => Promise<void>;
}

export interface MutationFlow<R> {
  /** True while a `run(...)` async action is in flight. Mirrors the layer's `actionStatus: "running"`. */
  pending: Accessor<boolean>;
  run: (fn: () => Promise<void> | void) => MutationRun<R>;
}

/**
 * Coordinate a layer's pending state with an async mutation and end it on success.
 *
 * @example
 * ```tsx
 * import { type LayerComponentProps, useMutationFlow } from "@stainless-code/solid-layers";
 *
 * function Confirm(props: LayerComponentProps<void, boolean>) {
 *   const flow = useMutationFlow(props.call);
 *   return (
 *     <button
 *       disabled={flow.pending()}
 *       onClick={() => void flow.run(() => Promise.resolve()).orEnd(true)}
 *     >
 *       Confirm
 *     </button>
 *   );
 * }
 * ```
 */
export function useMutationFlow<P, R, RootProps = unknown>(
  call: LayerCallContext<P, R, RootProps>,
): MutationFlow<R> {
  const [pending, setPending] = createSignal(false);

  const run = (fn: () => Promise<void> | void): MutationRun<R> => ({
    orEnd: async (response: R) => {
      setPending(true);
      call.setRunning(true);
      try {
        await fn();
        call.end(response);
      } finally {
        call.setRunning(false);
        setPending(false);
      }
    },
  });

  return { pending, run };
}

/** Open a layer on a pre-bound stack, with {@link DataTag} response and error inference. */
export interface ScopedOpen {
  <P, R, E = DefaultLayerError, D = unknown, RootProps = unknown>(
    options: OmitKeyof<
      OpenLayerOptions<P, R, E, D, RootProps> & {
        key: DataTag<LayerKey, R, E>;
      },
      "stack" | "validate"
    >,
  ): Promise<R>;
  <P, R = void, E = DefaultLayerError, D = unknown, RootProps = unknown>(
    options: OmitKeyof<OpenLayerOptions<P, R, E, D, RootProps>, "stack">,
  ): Promise<R>;
}

export interface LayerGroup {
  open: ScopedOpen;
  dismissAll: (response?: unknown) => void;
  states: Accessor<LayerState[]>;
  /** Renders the child stack inline — place inside the parent layer's DOM. */
  Outlet: Component<{ rootProps?: unknown }>;
  stackId: string;
}

/**
 * Create a child stack scoped to the calling layer's lifetime.
 *
 * The child stack is disposed and cleared via `cancelAll` when its parent
 * layer unmounts (`LayerCancelledError`).
 */
export function useLayerGroup<P, R, RootProps = unknown>(
  call: LayerCallContext<P, R, RootProps>,
  options?: LayerGroupOptions,
): LayerGroup {
  const client = useLayerClient();
  const stackId = childStackId(call, options?.name);
  const group = createLayerGroup(client, call, options);

  onCleanup(() => {
    group.dispose();
    client.cancelAll(group.stackId, { reason: "groupDispose" });
  });

  const states = useStack({ stack: stackId });
  const open = <
    P2,
    R2 = void,
    E = DefaultLayerError,
    D = unknown,
    RP = unknown,
  >(
    opts: OmitKeyof<OpenLayerOptions<P2, R2, E, D, RP>, "stack">,
  ) =>
    client.open({
      ...opts,
      stack: stackId,
    } as OpenLayerOptions<P2, R2, E, D, RP>);
  const dismissAll = (response?: unknown) =>
    client.dismissAll(stackId, response);

  function LayerGroupOutlet(props: { rootProps?: unknown }) {
    return createComponent(StackOutlet, {
      stack: stackId,
      get rootProps() {
        return props.rootProps;
      },
    });
  }

  return {
    open: open as unknown as ScopedOpen,
    dismissAll,
    states,
    Outlet: LayerGroupOutlet,
    stackId,
  };
}

export interface AppStack {
  open: ScopedOpen;
  dismissAll: (response?: unknown) => void;
  states: Accessor<LayerState[]>;
}

export interface AppLayerProps<P, R = void> {
  /** Layer definition with the stack supplied by the factory. */
  options: OmitKeyof<LayerOptions<P, R>, "stack">;
  /** Controlled visibility. `true` opens the layer; `false` dismisses it. */
  open: boolean;
  payload: P;
  /**
   * Called when the layer closes: with the answer, or with `undefined` if nobody
   * answered, for example after `open={false}` or `dismissAll()`. Not called after
   * `cancelAll()`, after a failed load that nobody tries again, or when this component
   * lets go while another `AppLayer` still shows the layer.
   */
  onResolved?: (response: R | undefined) => void;
}

export interface StackHook<HostProps> {
  StackProvider: (props: {
    client?: LayerClient;
    children: JSX.Element;
  }) => JSX.Element;
  useAppStack: () => AppStack;
  AppHost: (props: HostProps) => JSX.Element;
  AppLayer: <P, R = void>(props: AppLayerProps<P, R>) => null;
}

/** One open of an `AppLayer`; `layer` is set once `stack.open` returns. */
interface Opened<P, R> {
  stack: OwnerStack<P, R>;
  layer?: Layer<P, R>;
}

/** Create provider, host, controlled-layer, and access hooks bound to one stack. */
export function createStackHook<HostProps extends object = object>(
  config: {
    client?: LayerClient;
    stack?: string;
    Host?: Component<{ children: JSX.Element } & HostProps>;
  } = {},
): StackHook<HostProps> {
  const stackId = config.stack ?? "default";
  // On a server, all requests share what the hook makes.
  const shared = config.client ?? (isServer ? undefined : new LayerClient());

  function StackProvider(props: {
    client?: LayerClient;
    children: JSX.Element;
  }): JSX.Element {
    let own: LayerClient | undefined;
    return createComponent(LayerClientContext.Provider, {
      get value() {
        return props.client ?? shared ?? (own ??= new LayerClient());
      },
      get children() {
        return props.children;
      },
    });
  }

  function useAppStack(): AppStack {
    const client = useLayerClient();
    const states = useStack({ stack: stackId });
    const open = <
      P,
      R = void,
      E = DefaultLayerError,
      D = unknown,
      RootProps = unknown,
    >(
      options: OmitKeyof<OpenLayerOptions<P, R, E, D, RootProps>, "stack">,
    ) =>
      client.open({
        ...options,
        stack: stackId,
      } as OpenLayerOptions<P, R, E, D, RootProps>);
    const dismissAll = (response?: unknown) =>
      client.dismissAll(stackId, response);
    return { open: open as unknown as ScopedOpen, dismissAll, states };
  }

  function AppHost(props: HostProps): JSX.Element {
    const outlet = createComponent(StackOutlet, {
      stack: stackId,
      rootProps: props,
    });
    const Host = config.Host;
    return Host
      ? createComponent(Host, {
          ...(props as Record<string, unknown>),
          get children() {
            return outlet;
          },
        } as never)
      : outlet;
  }

  function AppLayer<P, R = void>(props: AppLayerProps<P, R>): null {
    const client = useLayerClient();
    let opened: Opened<P, R> | null = null;
    let latest: Opened<P, R> | null = null;
    const owner = {};

    // `on` tracks `open` alone. `loadFn`, `validate`, blockers and subscribers run in
    // here too, and what they read must not run the effect again.
    const sync = (isOpen: boolean): void => {
      if (isOpen && !opened) {
        const stack = ownerStack<P, R>(client.getStack(stackId));
        const mine: Opened<P, R> = { stack };
        opened = mine;
        latest = mine;
        const layer = stack.open({
          ...props.options,
          payload: props.payload,
          owner,
        });
        mine.layer = layer;
        // Closed while it opened, before `mine.layer` was set.
        if (opened !== mine) stack.release(layer, owner, { final: true });
        void layer.left.promise.then((answer) => {
          // No answer, or a newer open has taken over.
          if (!answer || latest !== mine) return;
          // Closed or unmounted here, while another one shows the layer.
          if (!stack.owns(layer, owner)) return;
          opened = null;
          untrack(() => props.onResolved)?.(answer.response);
        });
        layer.promise.promise.catch((error: unknown) => {
          // A failed load stays mounted, and closing must still dismiss it.
          if (opened === mine && !stack.getLayer(layer.id)) opened = null;
          // Real errors stay unhandled rejections, as with `void open()`.
          if (!isLayerCancelledError(error)) throw error;
        });
      } else if (!isOpen && opened) {
        const { stack, layer } = opened;
        if (layer) stack.release(layer, owner, { final: true });
        opened = null;
      }
    };
    // A memo, so that an expression like `count() > 0` counts only when its value changes.
    createEffect(
      on(
        createMemo(() => props.open),
        sync,
      ),
    );

    onCleanup(() => {
      if (opened) {
        const { stack, layer } = opened;
        if (layer) stack.release(layer, owner);
        opened = null;
      }
    });

    return null;
  }

  return {
    StackProvider,
    useAppStack,
    AppHost,
    AppLayer,
  };
}
