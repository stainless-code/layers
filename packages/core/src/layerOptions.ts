import type { DataTag } from "./dataTag";
import type {
  DefaultLayerError,
  LayerCallContext,
  LayerKey,
  LayerOptions,
  OmitKeyof,
} from "./types";

/** What a component is given: a function's props, or the fields of a class (Vue, Lit, Angular). */
type PropsOf<C> = C extends (props: infer Props, ...rest: never[]) => unknown
  ? Props
  : C extends abstract new (...args: never[]) => infer Instance
    ? Instance extends { $props: infer Props } | { props: infer Props }
      ? Props
      : Instance
    : unknown;

/**
 * The answer that a component types with its `call`; `never` if it names none. An
 * Angular signal input is a function that returns the `call`.
 */
type AnswerOf<C> =
  PropsOf<C> extends { call: (infer Call) | (() => infer Call) }
    ? Call extends LayerCallContext<infer _P, infer R, infer _Root>
      ? R
      : never
    : never;

/** Without a tag, `createLayer` says `unknown` and `client.open` says `void`. */
type TagIfNamed<Key extends LayerKey, R> = [R] extends [never]
  ? Key
  : DataTag<Key, R, DefaultLayerError>;

/**
 * Reusable options for a layer. Returns the same object at runtime. Its {@link DataTag}
 * on the key tells `LayerClient.open` and `createLayer` the type of the answer.
 *
 * The answer comes from the component, if its `call` names one, or from the type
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
export function layerOptions<const Key extends LayerKey, P, D, C>(
  options: LayerOptions<P, void, DefaultLayerError, D> & {
    key: Key;
    component?: C;
  },
): OmitKeyof<LayerOptions<P, unknown, DefaultLayerError, D>, "key"> & {
  key: TagIfNamed<Key, AnswerOf<C>>;
};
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
