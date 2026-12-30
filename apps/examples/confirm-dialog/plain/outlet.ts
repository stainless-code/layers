import { createCallContext } from "@stainless-code/layers";
import type { LayerClient } from "@stainless-code/layers";

type Component = (call: unknown, payload: unknown) => HTMLDialogElement;

/** Draws a dialog for each layer of the stack, and takes it away when the layer goes. */
export function drawLayers(client: LayerClient, parent: HTMLElement) {
  const stack = client.getStack();
  const drawn = new Map<string, HTMLDialogElement>();

  function draw() {
    const states = stack.getSnapshot();

    for (const [id, dialog] of drawn) {
      if (states.some((state) => state.id === id)) continue;
      dialog.close();
      dialog.remove();
      drawn.delete(id);
    }

    for (const state of states) {
      const layer = stack.getLayer(state.id);
      if (!layer || drawn.has(state.id)) continue;
      const component = layer.component as Component;
      const call = createCallContext(stack, layer, state);
      const dialog = component(call, state.payload);
      drawn.set(state.id, dialog);
      parent.append(dialog);
      dialog.showModal();
    }
  }

  draw();
  return stack.subscribe(draw);
}
