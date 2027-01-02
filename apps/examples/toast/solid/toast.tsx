import { layerOptions } from "@stainless-code/solid-layers";
import type { LayerComponentProps } from "@stainless-code/solid-layers";
import { createEffect, createSignal, onCleanup } from "solid-js";

function Toast(props: LayerComponentProps<{ text: string }, boolean>) {
  const [isHeld, setIsHeld] = createSignal(false);

  createEffect(() => {
    if (isHeld()) return;
    const timer = setTimeout(() => void props.call.end(false), 5000);
    onCleanup(() => clearTimeout(timer));
  });

  return (
    <div
      class="toast"
      onPointerEnter={() => setIsHeld(true)}
      onPointerLeave={() => setIsHeld(false)}
      onFocusIn={() => setIsHeld(true)}
      onFocusOut={() => setIsHeld(false)}
    >
      {props.payload.text}
      <button onClick={() => void props.call.end(true)}>Undo</button>
    </div>
  );
}

export const toast = layerOptions({
  stack: "toasts",
  key: ["toast"],
  component: Toast,
});
