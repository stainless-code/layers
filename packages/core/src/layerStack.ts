import { ControlledPromise } from "./controlledPromise";
import { LayerCancelledError } from "./errors";
import type { LayerCancelReason } from "./errors";
import { Layer } from "./layer";
import { createLayerGcCache } from "./layerGcCache";
import { listening, notifyManager } from "./notifyManager";
import { expectDrawn } from "./shown";
import { Subscribable } from "./subscribable";
import type {
  CancelQueuedArgs,
  DefaultLayerError,
  DismissAllArgs,
  EndArgs,
  LayerKey,
  LayerNotifyView,
  LayerState,
  StackBlockerFn,
  StackNotifyAction,
  StackNotifyEvent,
  StackOptions,
} from "./types";
import { keySignature } from "./utils";
import { validatePayload } from "./validators";
import type { Validator } from "./validators";

interface OpenOpts<P, D> {
  key: LayerKey;
  payload: P;
  component?: unknown;
  enteringDelay?: number;
  exitingDelay?: number;
  upsert?: boolean;
  loadFn?: (ctx: { payload: P; signal: AbortSignal }) => Promise<D> | D;
  validate?: Validator<P>;
  /** For adapters: the component that shows the layer, see {@link LayerStack#release}. */
  owner?: object;
}

interface QueuedEntry<P, R, E, D> {
  layer: Layer<P, R, E, D>;
  commit: () => void;
}

interface Asking {
  layer: object;
  blockers: ReadonlySet<unknown>;
  /** How many listeners were running. */
  depth: number;
  outer?: Asking;
}

/** While a blocker is being called: its layer, and who was asked on the way there. In one
 * place for all stacks, as a blocker may close a layer of another one. */
let asking: Asking | undefined;

/**
 * Manages the ordered layers for one surface.
 * Snapshots retain their references across batched notifications until their contents change.
 */
export class LayerStack<
  P = unknown,
  R = void,
  E = DefaultLayerError,
  D = unknown,
> extends Subscribable {
  readonly id: string;
  readonly options: StackOptions;

  /** @internal Allows LayerClient to `cancelAll` child stacks on parent dismissal. */
  onLayerDismiss?: (layer: Layer<P, R, E, D>) => void;

  /** @internal Fan-out hook for {@link LayerClient#subscribeNotify}. */
  onNotify?: (event: StackNotifyEvent) => void;
  /**
   * @internal For the stack of a group: `left` of the layer it belongs to. The layer itself
   * would stay in memory as long as the client.
   */
  parent?: Layer["left"];

  #layers: Layer<P, R, E, D>[] = [];
  #snapshot: LayerState<P, R, E, D>[] = [];
  #queuedSnapshot: LayerState<P, R, E, D>[] = [];
  #scopeQueue: QueuedEntry<P, R, E, D>[] = [];
  #notifySeq = 0;
  #pendingNotifyAction?: StackNotifyAction;
  #gcCache = createLayerGcCache<P, R, E, D>({
    gcTime: () => this.options.gcTime ?? 0,
    onBeforeStore: (layer) =>
      layer.setPartial({ phase: "dismissed", transition: "settled" }),
  });
  #blockers = new Set<StackBlockerFn>();
  /** Layers whose dismissal started with no blocker to ask, so nothing can keep them. */
  #certainToLeave = new WeakSet<Layer<P, R, E, D>>();

  constructor(id: string, options: StackOptions = {}) {
    super();
    this.id = id;
    this.options = options;
  }

  /** Returns a referentially stable snapshot between mutations. */
  getSnapshot = (): LayerState<P, R, E, D>[] => this.#snapshot;

  /** Returns serially queued layers, which are excluded from `getSnapshot`. */
  getQueuedSnapshot = (): LayerState<P, R, E, D>[] => this.#queuedSnapshot;

  /** @internal First materialization ping for devtools registry. */
  emitRegisterNotify(): void {
    this.#emitNotify("register");
  }

  getLayer(id: string): Layer<P, R, E, D> | undefined {
    return this.#layers.find((l) => l.id === id);
  }

  /** Topmost mounted layer for the key; a leaving layer only when no live one is left. */
  find(key: LayerKey): Layer<P, R, E, D> | undefined {
    const sig = keySignature(key);
    const matches = this.#layers.filter((l) => keySignature(l.key) === sig);
    return (
      matches.findLast((l) => l.state.phase !== "dismissed") ?? matches.at(-1)
    );
  }

  /**
   * @internal The layer `id` names, mounted or waiting. Without `id`, the one
   * `upsert` reuses: the topmost mounted, else the newest waiting. A layer that
   * blockers still decide about counts, because a veto keeps it.
   */
  findUnanswered(key: LayerKey, id?: string): Layer<P, R, E, D> | undefined {
    const sig = keySignature(key);
    const matches = (l: Layer<P, R, E, D>) =>
      l.state.phase !== "dismissed" &&
      keySignature(l.key) === sig &&
      (id === undefined ? !this.#certainToLeave.has(l) : l.id === id);
    return (
      this.#layers.findLast(matches) ??
      this.#scopeQueue.findLast((entry) => matches(entry.layer))?.layer
    );
  }

  /** The layer this open reuses: by key for `upsert`, else the one its owner has released. */
  #reusable(opts: OpenOpts<P, D>): Layer<P, R, E, D> | undefined {
    if (opts.upsert) {
      return this.findUnanswered(opts.key);
    }
    if (!opts.owner) {
      return undefined;
    }
    const sig = keySignature(opts.key);
    return [
      ...this.#layers,
      ...this.#scopeQueue.map((entry) => entry.layer),
    ].find(
      (l) =>
        // Let go, or let go while somebody else's close was still undecided. If another
        // component has taken it over since, the layer and its answer are theirs.
        (l.released || (l.dismissPending && l.owners.size === 0)) &&
        !l.final &&
        l.lastOwner === opts.owner &&
        l.state.phase !== "dismissed" &&
        !this.#certainToLeave.has(l) &&
        keySignature(l.key) === sig,
    );
  }

  addBlocker(fn: StackBlockerFn): () => void {
    this.#blockers.add(fn);
    return () => this.#blockers.delete(fn);
  }

  get #serial(): boolean {
    return this.options.scope?.strategy === "serial";
  }

  /** Serial occupancy — pending, active, or mounted error (block policy). */
  #hasActive(): boolean {
    return this.#layers.some(
      (l) =>
        l.state.phase === "pending" ||
        l.state.phase === "active" ||
        l.state.phase === "error",
    );
  }

  open(opts: OpenOpts<P, D>): Layer<P, R, E, D> {
    return notifyManager.batch(() => {
      const unopened = () =>
        new Layer<P, R, E, D>({
          key: opts.key,
          payload: opts.payload,
          index: this.#layers.length,
          stackSize: this.#layers.length,
          component: opts.component,
          enteringDelay: opts.enteringDelay,
          exitingDelay: opts.exitingDelay,
        });

      if (this.parent?.settled) {
        // Nothing draws this stack any more, so nobody could answer.
        const layer = unopened();
        this.#rejectCancel(layer, new LayerCancelledError("parentDismiss"));
        return layer;
      }

      let payload = opts.payload;
      if (opts.validate) {
        try {
          payload = validatePayload(opts.validate, opts.payload);
        } catch (error) {
          const layer = unopened();
          layer.reject(error as E);
          return layer;
        }
      }

      const existing = this.#reusable(opts);
      if (existing) {
        const failed = existing.state.phase === "error";
        this.#dispatch("update", () => {
          if (failed) {
            // The failed attempt is answered; this one gets its own promise.
            existing.promise = new ControlledPromise();
            existing.setPartial({
              error: undefined,
              phase: opts.loadFn ? "pending" : "active",
            });
          }
          if (opts.owner) {
            this.#takeOver(existing, opts.owner, payload);
          }
          existing.setPartial({ payload });
          this.#flush();
        });
        if (failed && opts.loadFn) {
          void this.#runLoad(existing, opts.loadFn);
        }
        this.#mountNext();
        return existing;
      }

      // Cached data suppresses a second load when the same key reopens.
      const cached = this.#gcCache.take(opts.key);
      const loadFn = cached ? undefined : opts.loadFn;
      const data = cached?.state.data;

      const layer = new Layer<P, R, E, D>({
        key: opts.key,
        payload,
        index: this.#layers.length,
        stackSize: this.#layers.length + 1,
        component: opts.component,
        enteringDelay: opts.enteringDelay,
        exitingDelay: opts.exitingDelay,
        data,
      });
      if (opts.owner) layer.owners.set(opts.owner, payload);

      const commit = () => this.#commit(layer, loadFn);

      if (this.#serial && (this.#hasActive() || this.#scopeQueue.length > 0)) {
        this.#dispatch("queue", () => {
          this.#scopeQueue.push({ layer, commit });
          layer.setPartial({ phase: "queued" });
          this.#flush();
        });
        return layer;
      }

      this.#dispatch("open", () => {
        commit();
      });
      return layer;
    });
  }

  #commit(layer: Layer<P, R, E, D>, loadFn: OpenOpts<P, D>["loadFn"]): void {
    this.#layers = [...this.#layers, layer];
    this.#reindex();
    const entering = layer.enteringDelay > 0;
    layer.setPartial({
      phase: loadFn ? "pending" : "active",
      transition: entering ? "entering" : "settled",
    });
    this.#flush();
    if (layer.aborted) {
      // A listener has closed it already.
      return;
    }
    try {
      if (process.env.NODE_ENV !== "production")
        expectDrawn(this as never, layer as never);
    } catch {}
    if (entering) {
      layer.enterTimer = setTimeout(
        () => this.#settleEnter(layer),
        layer.enteringDelay,
      );
    }
    if (loadFn) {
      void this.#runLoad(layer, loadFn);
    }
  }

  #settleEnter(layer: Layer<P, R, E, D>): void {
    layer.enterTimer = undefined;
    notifyManager.batch(() => {
      this.#dispatch("settle", () => {
        layer.setPartial({ transition: "settled" });
        this.#flush();
      });
    });
  }

  async #runLoad(
    layer: Layer<P, R, E, D>,
    loadFn: NonNullable<OpenOpts<P, D>["loadFn"]>,
  ): Promise<void> {
    let loading: Promise<D> | D;
    try {
      loading = loadFn({
        payload: layer.state.payload,
        signal: layer.abortController.signal,
      });
    } catch (error) {
      // Fails like a rejection, so `open` returns this attempt's promise first.
      loading = Promise.reject(error);
    }
    try {
      const data = await loading;
      if (layer.aborted) {
        return;
      }
      layer.setPartial({ data, phase: "active" });
      this.#dispatch("phase", () => {
        this.#flush();
      });
    } catch (error) {
      if (layer.aborted) {
        return;
      }
      const isAdvance =
        this.#serial &&
        (this.options.scope?.onLoadError ?? "block") === "advance";
      if (isAdvance) {
        // Drop the failed occupant and drain — no lasting error UI.
        // Mirror #commitDismiss: mark dismissed, then onLayerDismiss, then remove.
        layer.reject(error as E);
        this.#leave(layer, { error: error as E });
        this.onLayerDismiss?.(layer);
        this.#remove(layer);
        return;
      }
      layer.setPartial({ error: error as E, phase: "error" });
      layer.reject(error as E);
      this.#dispatch("phase", () => {
        this.#flush();
      });
    }
  }

  /**
   * Resolves the caller and aborts in-flight loading.
   * Exiting layers remain mounted until their transition settles.
   * A waiting layer follows the same rule, but leaves the queue without mounting.
   * While its blockers decide it keeps its place, and the queue waits for the decision
   * when its turn comes.
   * Response may be omitted when `undefined extends R` ({@link EndArgs}).
   */
  dismiss(layer: Layer<P, R, E, D>, ...args: EndArgs<R>): Promise<boolean> {
    const [response, opts] = args;
    const r = response as R;
    if (opts?.force) {
      this.#commitDismiss(layer, r);
      return Promise.resolve(true);
    }
    // Somebody wants it closed, so an owner no longer takes that back.
    layer.released = undefined;
    return this.#softDismiss(layer, r);
  }

  /**
   * For adapters: a component that opened `layer` with `owner` no longer shows it. The
   * layer stays as long as another owner shows it, with the payload of the one that opened
   * it last. The last one to let go dismisses it without a response.
   *
   * An owner that opens the layer again before the blockers have decided keeps it.
   *
   * @param opts.final - The component was told to close and has not just unmounted. Then
   * only another owner keeps the layer.
   */
  release(
    layer: Layer<P, R, E, D>,
    owner: object,
    opts?: { final?: boolean },
  ): void {
    this.#shareChanges(layer);
    if (!layer.owners.delete(owner)) {
      return;
    }
    if (layer.owners.size > 0) {
      this.#setPayload(layer, [...layer.owners.values()].at(-1) as P);
      return;
    }
    layer.lastOwner = owner;
    layer.final = opts?.final;
    if (layer.dismissPending) {
      return;
    }
    layer.released = new ControlledPromise();
    void this.#softDismiss(layer, undefined as R);
  }

  /** For adapters: whether `owner` shows `layer`, or was the last one to let it go. */
  owns(layer: Layer<P, R, E, D>, owner: object): boolean {
    return layer.owners.size > 0
      ? layer.owners.has(owner)
      : layer.lastOwner === owner;
  }

  /** A payload that no owner has brought, like a progress, belongs to all of them. */
  #shareChanges({ owners, state }: Layer<P, R, E, D>): void {
    if (!Object.is([...owners.values()].at(-1), state.payload)) {
      for (const owner of owners.keys()) owners.set(owner, state.payload);
    }
  }

  #takeOver(layer: Layer<P, R, E, D>, owner: object, payload: P): void {
    this.#shareChanges(layer);
    layer.owners.delete(owner);
    layer.owners.set(owner, payload);
    if (layer.released && !(layer.final && layer.lastOwner === owner)) {
      layer.released.resolve();
      layer.released = undefined;
      layer.dismissPending = undefined;
      layer.setPartial({ dismissing: false });
    }
  }

  #softDismiss(layer: Layer<P, R, E, D>, r: R): Promise<boolean> {
    // A listener that runs while a blocker is called is not the blocker.
    if (asking?.layer === layer && asking.depth === listening) {
      // A blocker closes the layer itself. If it joined, it would wait for its own answer.
      return this.#guardedDismiss(layer, r, asking.blockers);
    }
    // A blocker closes a layer whose own blocker is still deciding, further up: that one is
    // neither waited for, as it waits for this one, nor skipped, as it may say no.
    for (let up = asking?.outer; up; up = up.outer) {
      if (up.layer === layer && up.depth === listening)
        return Promise.resolve(false);
    }
    if (layer.dismissPending) {
      return layer.dismissPending;
    }
    if (layer.blockers.size + this.#blockers.size === 0) {
      this.#certainToLeave.add(layer);
      if (layer.state.phase === "queued") {
        // Leave now, before the occupant can make room for it.
        this.#commitDismiss(layer, r);
        return Promise.resolve(true);
      }
    }
    // Set before a subscriber is told, so that one who closes the layer too joins in.
    const pending = new ControlledPromise<boolean>();
    layer.dismissPending = pending.promise;
    void this.#guardedDismiss(layer, r)
      .finally(() => {
        if (layer.dismissPending === pending.promise) {
          layer.dismissPending = undefined;
        }
      })
      .then(pending.resolve, pending.reject);
    return pending.promise;
  }

  async #guardedDismiss(
    layer: Layer<P, R, E, D>,
    response: R,
    asked?: ReadonlySet<unknown>,
  ): Promise<boolean> {
    // Fresh read — concurrent force may dismiss while we await blockers.
    const alreadyDismissed = () => layer.state.phase === "dismissed";
    // Already exiting / dismissed — do not flip `dismissing` (Soft dismiss during exit).
    if (alreadyDismissed()) {
      return true;
    }
    const { released } = layer;
    notifyManager.batch(() => {
      this.#dispatch("phase", () => {
        layer.setPartial({ dismissing: true });
        this.#flush();
      });
    });
    const vetoed = await this.#vetoed(layer, released, asked);
    if (alreadyDismissed()) {
      return true;
    }
    if (released?.settled) {
      // An owner has taken the layer back.
      return false;
    }
    if (vetoed) {
      notifyManager.batch(() => {
        this.#dispatch("dismissVetoed", () => {
          this.#certainToLeave.delete(layer);
          layer.setPartial({ dismissing: false });
          this.#flush();
        });
        this.#mountNext();
      });
      return false;
    }
    this.#commitDismiss(layer, response);
    return true;
  }

  async #vetoed(
    layer: Layer<P, R, E, D>,
    released?: ControlledPromise<void>,
    asked: ReadonlySet<unknown> = new Set(),
  ): Promise<boolean> {
    const checks: Array<readonly [unknown, () => boolean | Promise<boolean>]> =
      [
        ...[...layer.blockers].map((fn) => [fn, () => fn()] as const),
        ...[...this.#blockers].map(
          (fn) => [fn, () => fn(layer.state as LayerState)] as const,
        ),
      ].filter(([blocker]) => !asked.has(blocker));
    if (released && checks.length > 0) {
      // A component that mounts again does so at once. Ask only if none does.
      await Promise.resolve();
    }
    for (const [blocker, check] of checks) {
      if (released?.settled || layer.state.phase === "dismissed") {
        return true;
      }
      let allowed: unknown;
      try {
        // A layer that leaves another way takes its question along: nobody can answer it.
        allowed = await Promise.race([
          this.#ask(check, { layer, blockers: new Set([...asked, blocker]) }),
          layer.left.promise,
        ]);
      } catch (error) {
        // Fail-closed: an errored predicate vetoes (protect user data).
        console.warn("[layers] blocker threw; treating as veto", error);
        allowed = false;
      }
      if (!allowed) {
        return true;
      }
    }
    return false;
  }

  #ask(
    check: () => boolean | Promise<boolean>,
    question: Pick<Asking, "layer" | "blockers">,
  ): boolean | Promise<boolean> {
    const outer = asking;
    asking = { ...question, depth: listening, outer };
    try {
      return check();
    } finally {
      asking = outer;
    }
  }

  #commitDismiss(layer: Layer<P, R, E, D>, response: R): void {
    if (layer.state.phase === "dismissed") {
      return;
    }
    const waiting = layer.state.phase === "queued";
    notifyManager.batch(() => {
      this.#dispatch("dismiss", () => {
        this.#scopeQueue = this.#scopeQueue.filter(
          (entry) => entry.layer !== layer,
        );
        this.#leave(layer, {
          transition: waiting ? "settled" : "exiting",
          response,
        });
        this.#flush();
        this.onLayerDismiss?.(layer);
      });
    });
    if (layer.exitingDelay > 0 && !waiting) {
      layer.exitTimer = setTimeout(
        () => this.#remove(layer),
        layer.exitingDelay,
      );
    } else {
      this.#remove(layer);
    }
  }

  /**
   * The one way out for a layer: answers it if `patch` has a response, stops its timers
   * and its load, marks it dismissed, and ends a dismissal that still waits for blockers.
   */
  #leave(
    layer: Layer<P, R, E, D>,
    patch: Partial<LayerState<P, R, E, D>>,
  ): void {
    const answer =
      "response" in patch && !layer.promise.settled
        ? { response: patch.response as R }
        : undefined;
    if (answer) layer.resolve(answer.response);
    clearTimeout(layer.enterTimer);
    layer.enterTimer = undefined;
    clearTimeout(layer.exitTimer);
    layer.exitTimer = undefined;
    layer.setPartial({
      phase: "dismissed",
      transition: "settled",
      ended: true,
      dismissing: false,
      ...patch,
    });
    // Only now: an abort listener that upserts must not find this layer.
    layer.abort();
    layer.left.resolve(answer);
  }

  settle(layer: Layer<P, R, E, D>): void {
    const t = layer.state.transition;
    if (t === "entering") {
      if (layer.enterTimer) {
        clearTimeout(layer.enterTimer);
        layer.enterTimer = undefined;
      }
      notifyManager.batch(() => {
        this.#dispatch("settle", () => {
          layer.setPartial({ transition: "settled" });
          this.#flush();
        });
      });
    } else if (t === "exiting") {
      if (layer.exitTimer) {
        clearTimeout(layer.exitTimer);
        layer.exitTimer = undefined;
      }
      this.#remove(layer);
    }
  }

  /**
   * Bulk-dismisses active and queued layers, completing every `open()` with
   * `response`, or with `undefined` if it is left out.
   * Waits while a blocker is asked, but not for a layer that has left another way.
   * Honors {@link DismissAllMode}; does not reject — use {@link cancelAll} for
   * teardown without a completion value.
   */
  async dismissAll(...args: DismissAllArgs<R>): Promise<void> {
    const [response, opts] = args;
    const r = response as R;
    const mode = opts?.mode ?? this.options.dismissAllMode ?? "skipBlocked";
    // Final labeled snapshot: active-only stacks only emit per-layer `"dismiss"`.
    const shouldEmit = this.#scopeQueue.length > 0 || this.#layers.length > 0;
    try {
      notifyManager.batch(() => {
        // Drain the queue FIRST so a dismissed active layer's #remove does
        // not activate a queued one. Queued callers get their response
        // without ever mounting.
        for (const entry of this.#scopeQueue) {
          this.#leave(entry.layer, { response: r });
        }
        this.#scopeQueue = [];
        this.#flush();
      });
      for (const l of this.#layers) {
        if (mode === "force") {
          await this.dismiss(l, r, { force: true });
          continue;
        }
        const ok = await this.dismiss(l, r);
        if (!ok && mode === "stopAtBlocked") {
          return;
        }
      }
    } finally {
      if (shouldEmit) {
        this.#emitNotify("dismissAll");
      }
    }
  }

  /**
   * Force-clears the stack and rejects every open/queued caller with
   * {@link LayerCancelledError}. Skips blockers. System teardown path —
   * use {@link dismissAll} when completing with a response.
   *
   * @param opts.reason - Propagated on each rejection.
   * @default opts.reason `"cancelAll"`
   */
  async cancelAll(opts?: { reason?: LayerCancelReason }): Promise<void> {
    const error = new LayerCancelledError(opts?.reason ?? "cancelAll");
    const shouldEmit = this.#scopeQueue.length > 0 || this.#layers.length > 0;
    try {
      notifyManager.batch(() => {
        for (const entry of this.#scopeQueue) {
          this.#rejectCancel(entry.layer, error);
        }
        this.#scopeQueue = [];
        const mounted = [...this.#layers];
        this.#layers = [];
        // Reject + flush before hooks so a throwing onLayerDismiss cannot
        // leave later open() pending or a stale non-empty snapshot.
        for (const layer of mounted) {
          this.#rejectCancel(layer, error);
        }
        this.#flush();
        for (const layer of mounted) {
          this.onLayerDismiss?.(layer);
          this.#gcCache.maybeStore(layer);
        }
      });
    } finally {
      if (shouldEmit) {
        this.#emitNotify("cancelAll");
      }
    }
  }

  /** Abort, reject open(), mark dismissed — no completion response. */
  #rejectCancel(layer: Layer<P, R, E, D>, error: LayerCancelledError): void {
    layer.reject(error as E);
    // Prevent unhandledrejection when callers used void open().
    void layer.promise.promise.catch(() => {});
    this.#leave(layer, {});
  }

  /**
   * Resolves and removes a serially queued layer without mounting it (skips blockers).
   * No `id` → FIFO head for the key; `{ id }` → exact queued match (`undefined` matches nobody).
   * Response may be omitted when `undefined extends R` ({@link CancelQueuedArgs} /
   * {@link EndArgs} gate).
   */
  cancelQueued(key: LayerKey, ...args: CancelQueuedArgs<R>): boolean {
    const [response, opts] = args;
    const r = response as R;
    return notifyManager.batch(() => {
      return this.#dispatch("cancelQueued", () => {
        const sig = keySignature(key);
        const idx = this.#scopeQueue.findIndex((entry) => {
          if (keySignature(entry.layer.key) !== sig) return false;
          return opts && "id" in opts ? entry.layer.id === opts.id : true;
        });
        if (idx === -1) {
          return false;
        }
        const entry = this.#scopeQueue[idx]!;
        this.#leave(entry.layer, { response: r });
        this.#scopeQueue.splice(idx, 1);
        this.#flush();
        this.#mountNext();
        return true;
      });
    });
  }

  update(layer: Layer<P, R, E, D>, patch: Partial<P>): void {
    this.#setPayload(layer, { ...layer.state.payload, ...patch });
  }

  #setPayload(layer: Layer<P, R, E, D>, payload: P): void {
    notifyManager.batch(() => {
      this.#dispatch("update", () => {
        layer.setPartial({ payload });
        this.#flush();
      });
    });
  }

  setRunning(layer: Layer<P, R, E, D>, running: boolean): void {
    notifyManager.batch(() => {
      this.#dispatch("setRunning", () => {
        layer.setRunning(running);
        this.#flush();
      });
    });
  }

  #remove(layer: Layer<P, R, E, D>): void {
    notifyManager.batch(() => {
      this.#dispatch("remove", () => {
        this.#layers = this.#layers.filter((l) => l.id !== layer.id);
        this.#reindex();
        this.#flush();
        this.#gcCache.maybeStore(layer);
        this.#mountNext();
      });
    });
  }

  /** Mounts the head of the queue once the stack is empty and nobody decides about it. */
  #mountNext(): void {
    const next = this.#scopeQueue[0];
    if (!next || this.#layers.length > 0 || next.layer.state.dismissing) {
      return;
    }
    this.#scopeQueue.shift();
    this.#dispatch("open", () => {
      next.commit();
    });
  }

  #reindex(): void {
    this.#layers.forEach((l, i) =>
      l.setPartial({ index: i, stackSize: this.#layers.length }),
    );
  }

  /** Preserves snapshot identity when batching produces no observable change. */
  #flush(): void {
    const next = this.#layers.map((l) => l.state);
    const nextQueued = this.#scopeQueue.map((entry) => entry.layer.state);
    const snapshotUnchanged =
      next.length === this.#snapshot.length &&
      next.every((s, i) => s === this.#snapshot[i]);
    const queuedUnchanged =
      nextQueued.length === this.#queuedSnapshot.length &&
      nextQueued.every((s, i) => s === this.#queuedSnapshot[i]);
    if (snapshotUnchanged && queuedUnchanged) {
      return;
    }
    if (!snapshotUnchanged) {
      this.#snapshot = next;
    }
    if (!queuedUnchanged) {
      this.#queuedSnapshot = nextQueued;
    }
    this.notify();
    const action = this.#pendingNotifyAction;
    if (action !== undefined) {
      this.#pendingNotifyAction = undefined;
      this.#emitNotify(action);
    }
  }

  #dispatch<T>(action: StackNotifyAction, run: () => T): T {
    this.#pendingNotifyAction = action;
    try {
      return run();
    } finally {
      this.#pendingNotifyAction = undefined;
    }
  }

  #emitNotify(action: StackNotifyAction): void {
    if (!this.onNotify) {
      return;
    }
    this.#notifySeq += 1;
    this.onNotify({
      stackId: this.id,
      seq: this.#notifySeq,
      ts: Date.now(),
      action,
      active: this.#snapshot.map((state) => projectLayerNotifyView(state)),
      queued: this.#queuedSnapshot.map((state) =>
        projectLayerNotifyView(state),
      ),
    });
  }
}

function projectLayerNotifyView(
  state: LayerState<unknown, unknown, unknown, unknown>,
): LayerNotifyView {
  const { payload, payloadTruncated } = projectJsonSafePayload(state.payload);
  const view: LayerNotifyView = {
    id: state.id,
    key: keySignature(state.key),
    phase: state.phase,
    transition: state.transition,
    actionStatus: state.actionStatus,
    dismissing: state.dismissing,
    ended: state.ended,
    index: state.index,
    stackSize: state.stackSize,
  };
  if (payload !== undefined) {
    view.payload = payload;
  }
  if (payloadTruncated) {
    view.payloadTruncated = true;
  }
  return view;
}

function projectJsonSafePayload(raw: unknown): {
  payload?: unknown;
  payloadTruncated?: boolean;
} {
  if (raw === undefined) {
    return {};
  }
  if (typeof raw === "number" && !Number.isFinite(raw)) {
    return { payloadTruncated: true };
  }
  try {
    return { payload: JSON.parse(JSON.stringify(raw)) as unknown };
  } catch {
    return { payloadTruncated: true };
  }
}
