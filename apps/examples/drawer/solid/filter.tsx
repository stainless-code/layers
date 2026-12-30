import { layerOptions } from "@stainless-code/solid-layers";
import type { LayerComponentProps } from "@stainless-code/solid-layers";
import { onCleanup, onMount } from "solid-js";

import "./drawer.css";

type Filter = "all" | "open" | "done";

function FilterDrawer(props: LayerComponentProps<{ filter: Filter }, Filter>) {
  let drawer!: HTMLDialogElement;

  onMount(() => drawer.showModal());
  onCleanup(() => drawer.close());

  return (
    <dialog
      ref={drawer}
      class="drawer"
      data-transition={props.transition}
      aria-label="Filter"
      onCancel={(event) => {
        event.preventDefault();
        void props.call.end(props.payload.filter);
      }}
    >
      <h2>Filter</h2>
      <button onClick={() => void props.call.end("all")}>All tasks</button>
      <button onClick={() => void props.call.end("open")}>Open tasks</button>
      <button onClick={() => void props.call.end("done")}>Done tasks</button>
    </dialog>
  );
}

export const chooseFilter = layerOptions<{ filter: Filter }, Filter>({
  key: ["filter"],
  component: FilterDrawer,
  exitingDelay: 250,
});
