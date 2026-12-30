import { layerOptions } from "@stainless-code/preact-layers";
import type { LayerComponentProps } from "@stainless-code/preact-layers";
import { useLayoutEffect, useRef } from "preact/hooks";

import "./drawer.css";

type Filter = "all" | "open" | "done";

function FilterDrawer({
  call,
  payload,
  transition,
}: LayerComponentProps<{ filter: Filter }, Filter>) {
  const drawer = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const element = drawer.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={drawer}
      class="drawer"
      data-transition={transition}
      aria-label="Filter"
      onCancel={(event) => {
        event.preventDefault();
        void call.end(payload.filter);
      }}
    >
      <h2>Filter</h2>
      <button onClick={() => void call.end("all")}>All tasks</button>
      <button onClick={() => void call.end("open")}>Open tasks</button>
      <button onClick={() => void call.end("done")}>Done tasks</button>
    </dialog>
  );
}

export const chooseFilter = layerOptions<{ filter: Filter }, Filter>({
  key: ["filter"],
  component: FilterDrawer,
  exitingDelay: 250,
});
