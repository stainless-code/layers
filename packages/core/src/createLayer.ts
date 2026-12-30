import type { DataTag } from "./dataTag";
import type { Layer } from "./layer";
import type { LayerClient } from "./layerClient";
import type { LayerStack } from "./layerStack";
import type {
  CancelQueuedArgs,
  DefaultLayerError,
  HandleDismissArgs,
  LayerKey,
  LayerOptions,
  OpenArgs,
} from "./types";
import { assertLayerKey, keySignature } from "./utils";
import type {
  InferValidatorOutput,
  OpenValidatePayload,
  Validator,
} from "./validators";

interface OpenOpts<P, D> {
  key: LayerKey;
  payload: P;
  component?: unknown;
  enteringDelay?: number;
  exitingDelay?: number;
  upsert?: boolean;
  loadFn?: (ctx: { payload: P; signal: AbortSignal }) => Promise<D> | D;
  validate?: Validator<P>;
}

/** Prevents validated options from falling through to the unvalidated overload. */
type NoValidateOptions<Opts> = Opts extends { validate: Validator<unknown> }
  ? never
  : Opts;

/**
 * Identity-bound layer ops + escapes (`stack` / `client` / `options` / `current`).
 * `open`/`upsert` take payload only; stack-level ops route via `.stack`.
 */
export interface LayerHandle<P, R, E, D, RP> {
  open: (...args: OpenArgs<P>) => Promise<R>;
  upsert: (...args: OpenArgs<P>) => Promise<R>;
  /**
   * Dismiss the topmost live layer with this key, or exactly the layer with `{ id }`.
   * A key means what is on screen, so only `{ id }` reaches a waiting layer.
   * `{ id: undefined }` names no layer and dismisses nothing.
   * Resolves `false` when vetoed or when no such layer matches.
   * Response optional iff `undefined extends R` ({@link HandleDismissArgs} /
   * {@link EndArgs} gate).
   */
  dismiss: (...args: HandleDismissArgs<R>) => Promise<boolean>;
  /**
   * Patch the topmost live layer with this key. A waiting one is patched only if no
   * layer with the key is mounted, not even a leaving one; then it is the newest.
   * With `{ id }`, exactly that layer, mounted or waiting.
   * `{ id: undefined }` names no layer and updates nothing.
   */
  update: (patch: Partial<P>, opts?: { id?: string }) => void;
  /**
   * Resolves and removes a serially queued layer without mounting (skips blockers).
   * No `id` → FIFO head for this key; `{ id }` → exact queued match (`undefined` matches nobody).
   * Response may be omitted when `undefined extends R` ({@link CancelQueuedArgs} /
   * {@link EndArgs} gate).
   */
  cancelQueued: (...args: CancelQueuedArgs<R>) => boolean;
  readonly client: LayerClient;
  readonly stack: LayerStack<P, R, E, D>;
  readonly options: LayerOptions<P, R, E, D, RP> & {
    key: DataTag<LayerKey, R, E>;
  };
  /** Live-checked bound instance (`null` when not in the stack). */
  readonly current: Layer<P, R, E, D> | null;
}

/**
 * Validated handle: `open`/`upsert` take schema **input** ({@link OpenValidatePayload});
 * `current`/`update` use parsed **output**.
 */
export interface ValidatedLayerHandle<
  V extends Validator<unknown>,
  R,
  E,
  D,
  RP,
> extends Omit<
  LayerHandle<InferValidatorOutput<V>, R, E, D, RP>,
  "open" | "upsert"
> {
  open: (...args: OpenArgs<OpenValidatePayload<V>>) => Promise<R>;
  upsert: (...args: OpenArgs<OpenValidatePayload<V>>) => Promise<R>;
}

/**
 * Wire `layerOptions` + a {@link LayerClient} into a headless {@link LayerHandle}.
 *
 * @example
 * ```ts
 * const c = createLayer(confirm, client);
 * const ok = await c.open({ title: "Remove?" });
 * ```
 */
export function createLayer<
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
  client: LayerClient,
): ValidatedLayerHandle<V, R, E, D, RP>;

export function createLayer<
  P,
  R,
  E = DefaultLayerError,
  D = unknown,
  RP = unknown,
>(
  options: NoValidateOptions<LayerOptions<P, R, E, D, RP> & { key: LayerKey }>,
  client: LayerClient,
): LayerHandle<P, R, E, D, RP>;

export function createLayer<
  P,
  R,
  E = DefaultLayerError,
  D = unknown,
  RP = unknown,
>(
  options: LayerOptions<P, R, E, D, RP> & { key: LayerKey },
  client: LayerClient,
): LayerHandle<P, R, E, D, RP> {
  const stackId = options.stack ?? "default";
  const stack = client.getStack(stackId) as unknown as LayerStack<P, R, E, D>;
  const opts = options as LayerOptions<P, R, E, D, RP> & {
    key: DataTag<LayerKey, R, E>;
  };
  type Handle = LayerHandle<P, R, E, D, RP>;
  assertLayerKey(opts.key);
  let mine: Layer<P, R, E, D> | undefined;

  const toOpenOpts = (payload: P): OpenOpts<P, D> => ({
    key: opts.key,
    payload,
    component: opts.component,
    enteringDelay: opts.enteringDelay,
    exitingDelay: opts.exitingDelay,
    upsert: opts.upsert,
    loadFn: opts.loadFn,
    validate: opts.validate,
  });

  // `{ id: undefined }` names a layer that is not there; only no `id` at all means the key.
  const byKey = (o?: { id?: string }): boolean => !o || !("id" in o);

  const target = (o?: { id?: string }): Layer<P, R, E, D> | undefined => {
    const id = byKey(o) ? undefined : (o?.id ?? "");
    // The client may come from an older core of the app, and up to 0.2.4 that has no such lookup.
    if (!(stack as Partial<typeof stack>).findUnanswered) {
      const l = id === undefined ? stack.find(opts.key) : stack.getLayer(id);
      return l && keySignature(l.key) === keySignature(opts.key)
        ? l
        : undefined;
    }
    return stack.findUnanswered(opts.key, id);
  };

  const live = (l?: Layer<P, R, E, D>): l is Layer<P, R, E, D> =>
    l !== undefined && l.state.phase !== "dismissed";

  return {
    open: ((payload: P) => {
      mine = stack.open(toOpenOpts(payload));
      return mine.promise.promise;
    }) as Handle["open"],
    upsert: ((payload: P) => {
      mine = stack.open({ ...toOpenOpts(payload), upsert: true });
      return mine.promise.promise;
    }) as Handle["upsert"],
    dismiss: (...args) => {
      const [response, o] = args;
      const l = byKey(o) ? stack.find(opts.key) : target(o);
      return live(l)
        ? stack.dismiss(l, response as R, { force: o?.force })
        : Promise.resolve(false);
    },
    update: (patch, o) => {
      const l = (byKey(o) && stack.find(opts.key)) || target(o);
      if (live(l)) stack.update(l, patch);
    },
    cancelQueued: (...args) => {
      const [response, o] = args;
      return stack.cancelQueued(opts.key, response as R, o);
    },
    client,
    stack,
    options: opts,
    get current(): Layer<P, R, E, D> | null {
      return (mine ? (stack.getLayer(mine.id) ?? null) : null) as Layer<
        P,
        R,
        E,
        D
      > | null;
    },
  };
}
