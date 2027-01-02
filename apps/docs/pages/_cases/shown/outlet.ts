import type { LayerStack, LayerState } from "@stainless-code/layers";

/** Draws each open layer of a stack, and takes it away when it has left. */
export const drawStack = <Payload, Response>(
  stack: LayerStack<Payload, Response>,
  outlet: HTMLElement,
  draw: (layer: LayerState<Payload, Response>) => HTMLElement,
): (() => void) => {
  const drawn = new Map<string, HTMLElement>();
  const update = (): void => {
    const layers = stack.getSnapshot();
    for (const [id, element] of drawn) {
      if (layers.some((layer) => layer.id === id)) continue;
      element.remove();
      drawn.delete(id);
    }
    for (const layer of layers) {
      const element = drawn.get(layer.id) ?? draw(layer);
      if (!drawn.has(layer.id)) outlet.append(element);
      drawn.set(layer.id, element);
      element.classList.toggle("leaving", layer.phase === "dismissed");
    }
  };
  update();
  return stack.subscribe(update);
};
