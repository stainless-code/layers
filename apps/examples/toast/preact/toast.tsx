import { layerOptions } from "@stainless-code/preact-layers";
import type { LayerComponentProps } from "@stainless-code/preact-layers";
import { useEffect, useState } from "preact/hooks";

function Toast({
  call,
  payload,
}: LayerComponentProps<{ text: string }, boolean>) {
  const [isHeld, setIsHeld] = useState(false);

  // `call` is a new object after each render, but the toast is the same. With it in the
  // list, a second toast would start the time of the first one again.
  useEffect(() => {
    if (isHeld) return;
    const timer = setTimeout(() => void call.end(false), 5000);
    return () => clearTimeout(timer);
  }, [isHeld]);

  return (
    <div
      class="toast"
      onPointerEnter={() => setIsHeld(true)}
      onPointerLeave={() => setIsHeld(false)}
      onFocusIn={() => setIsHeld(true)}
      onFocusOut={() => setIsHeld(false)}
    >
      {payload.text}
      <button onClick={() => void call.end(true)}>Undo</button>
    </div>
  );
}

export const toast = layerOptions({
  stack: "toasts",
  key: ["toast"],
  component: Toast,
});
