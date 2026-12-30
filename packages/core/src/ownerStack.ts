import { ControlledPromise } from "./controlledPromise";
import type { Layer } from "./layer";
import type { LayerStack } from "./layerStack";

/** What an `AppLayer` needs of a stack. */
export type OwnerStack<P, R> = Pick<
  LayerStack<P, R>,
  "open" | "getLayer" | "release" | "owns"
>;

/**
 * For adapters: the stack that an `AppLayer` opens its layer on. An app may install a core
 * of its own, and its client then comes from that one. A core up to 0.2.5 knows no owners,
 * so with it an `AppLayer` works as it did then: each one closes the layer that it opened.
 */
export function ownerStack<P, R>(source: LayerStack): OwnerStack<P, R> {
  const stack = source as unknown as LayerStack<P, R>;
  if ("release" in source) return stack;
  return {
    open(opts) {
      const layer = stack.open(opts);
      const left: Layer<P, R>["left"] = new ControlledPromise();
      layer.promise.promise.then(
        (response) => left.resolve({ response }),
        () => {
          // A layer whose load has failed is still there.
          if (!stack.getLayer(layer.id)) left.resolve(undefined);
        },
      );
      return Object.assign(layer, { left });
    },
    getLayer: (id) => stack.getLayer(id),
    release(layer) {
      if (!layer.left.settled) void stack.dismiss(layer, undefined as R);
    },
    owns: () => true,
  };
}
