import type { Layer } from "./layer";
import type { LayerStack } from "./layerStack";
import { keySignature } from "./utils";

// During development: a warning when nothing shows a stack.
//
// A listener is no proof of an outlet, because `useLayer` and `useStack` listen too. But
// whoever draws a layer makes its `call`, in every adapter. Each caller stands in
// `try { if (process.env.NODE_ENV !== "production") … } catch {}`: a production build drops
// that with everything in here, and a page without a bundler has no `process`.

type AnyLayer = Pick<Layer, "key" | "component" | "left">;
type AnyStack = Pick<LayerStack, "id">;

const drawn = /* @__PURE__ */ new WeakSet<AnyLayer>();
const warned = /* @__PURE__ */ new WeakSet<AnyStack>();
const others = /* @__PURE__ */ new WeakMap<AnyStack, () => string[]>();

/** Somebody has made the `call` of `layer`. */
export function isDrawn(layer: AnyLayer): void {
  drawn.add(layer);
}

/** `inUse` gives the ids of the other stacks that somebody listens to. */
export function hasNeighbours(stack: AnyStack, inUse: () => string[]): void {
  others.set(stack, inUse);
}

/** Warns once per stack if nobody draws `layer`, which has just been mounted. */
export function expectDrawn(stack: AnyStack, layer: AnyLayer): void {
  // A server draws nothing, and waits for nobody.
  if (typeof document === "undefined" || warned.has(stack)) return;
  const timer = setTimeout(() => {
    if (drawn.has(layer) || warned.has(stack)) return;
    warned.add(stack);
    const inUse = (others.get(stack)?.() ?? []).map((id) => `"${id}"`);
    console.warn(
      [
        `[layers] Nothing shows the stack "${stack.id}", so nobody can answer the layer ${keySignature(layer.key)}.`,
        "Is an outlet for this stack on the page?",
        layer.component === undefined &&
          "The layer has no `component`, and an outlet that draws components skips it.",
        inUse.length > 0 && `Other stacks in use: ${inUse.join(", ")}.`,
        "If you draw it yourself without its `call`, ignore this.",
      ]
        .filter(Boolean)
        .join(" "),
    );
  }, 1000);
  // In Node the timer must not keep the process alive. In a page it is a number.
  (timer as { unref?: () => void }).unref?.();
  void layer.left.promise.then(() => clearTimeout(timer));
}
