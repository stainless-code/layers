import type { DataTag } from "./dataTag";
import type { StandardSchemaV1 } from "./standardSchema";
import type {
  DefaultLayerError,
  LayerCallContext,
  LayerKey,
  LayerOptions,
  OmitKeyof,
} from "./types";

/**
 * What a component is given: the props, or the fields of a Lit or Angular class.
 *
 * With `=> void`, TypeScript does not look at what the component returns. That could depend
 * on these options, if the component opens itself.
 */
type PropsOf<C> = C extends (props: infer Props, ...rest: never[]) => void
  ? Props
  : C extends abstract new (...args: never[]) => infer Instance
    ? Instance extends { $props: infer Props } | { props: infer Props }
      ? Props
      : Fields<Instance>
    : unknown;

/** An Angular signal input is a function that returns the value. */
type Fields<Instance> = {
  [K in keyof Instance &
    ("call" | "payload")]: Instance[K] extends () => infer V ? V : Instance[K];
};

/** The answer that a component types with its `call`; `never` if it names none. */
type AnswerOf<C> =
  PropsOf<C> extends { call: LayerCallContext<infer _P, infer R, infer _Root> }
    ? R
    : never;

/** The payload that a component types with `payload` or else with its `call`. */
type PayloadOf<C> = "payload" extends keyof PropsOf<C>
  ? PropsOf<C>["payload"]
  : PropsOf<C> extends {
        call: LayerCallContext<infer P, infer _R, infer _Root>;
      }
    ? P
    : unknown;

/** What `validate` or `loadFn` says about the payload goes before the component. */
type PayloadFrom<P, C> = unknown extends P ? PayloadOf<C> : P;

/** A schema keeps its own type, because `open` takes its input and not its output. */
type ValidateOf<V> = V extends StandardSchemaV1 ? { validate: V } : unknown;

type NamedOrUnknown<R> = [R] extends [never] ? unknown : R;

/** Without a tag, `createLayer` says `unknown` and `client.open` says `void`. */
type TagIfNamed<Key extends LayerKey, R> = [R] extends [never]
  ? Key
  : DataTag<Key, R, DefaultLayerError>;

/**
 * Reusable options for a layer. Returns the same object at runtime. Its {@link DataTag}
 * on the key tells `LayerClient.open` and `createLayer` the type of the answer.
 *
 * Payload and answer come from the component, if its `call` names them, or from the type
 * arguments: `layerOptions<Payload, Answer>`.
 *
 * @example
 * ```ts
 * import { LayerClient, layerOptions } from "@stainless-code/layers";
 *
 * const client = new LayerClient();
 * const confirm = layerOptions<{ title: string }, boolean>({
 *   key: ["confirm", "remove"],
 * });
 * const ok = await client.open({ ...confirm, payload: { title: "Remove?" } });
 * //    ^? boolean
 * ```
 */
export function layerOptions<const Key extends LayerKey, P, D, C, V>(
  options: OmitKeyof<LayerOptions<P, void, DefaultLayerError, D>, "loadFn"> & {
    key: Key;
    component?: C;
    validate?: V;
    loadFn?: (ctx: {
      payload: PayloadFrom<P, C>;
      signal: AbortSignal;
    }) => Promise<D> | D;
  },
): OmitKeyof<
  LayerOptions<
    PayloadFrom<P, C>,
    NamedOrUnknown<AnswerOf<C>>,
    DefaultLayerError,
    D
  >,
  "key" | (keyof ValidateOf<V> & "validate")
> & { key: TagIfNamed<Key, AnswerOf<C>> } & ValidateOf<V>;
/** With the payload alone, the answer has no type: `unknown` for a handle. */
export function layerOptions<P>(
  options: LayerOptions<P> & { key: LayerKey },
): OmitKeyof<LayerOptions<P, unknown>, "key"> & { key: LayerKey };
/** Names the payload and the answer, and if needed the error and the loaded data. */
export function layerOptions<
  P,
  R,
  E = DefaultLayerError,
  D = unknown,
  RootProps = unknown,
  const Key extends LayerKey = LayerKey,
>(
  options: LayerOptions<P, R, E, D, RootProps> & { key: Key },
): LayerOptions<P, R, E, D, RootProps> & { key: DataTag<Key, R, E> };
export function layerOptions<
  P,
  R,
  E = DefaultLayerError,
  D = unknown,
  RootProps = unknown,
  const Key extends LayerKey = LayerKey,
>(
  options: LayerOptions<P, R, E, D, RootProps> & { key: Key },
): LayerOptions<P, R, E, D, RootProps> & { key: DataTag<Key, R, E> } {
  return options as LayerOptions<P, R, E, D, RootProps> & {
    key: DataTag<Key, R, E>;
  };
}
