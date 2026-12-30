import { layerOptions } from "@stainless-code/solid-layers";
import type { LayerComponentProps } from "@stainless-code/solid-layers";
import { createUniqueId, onCleanup, onMount } from "solid-js";

interface Question {
  title: string;
  action: string;
}

function ConfirmDialog(props: LayerComponentProps<Question, boolean>) {
  let dialog!: HTMLDialogElement;
  const title = createUniqueId();

  onMount(() => dialog.showModal());
  onCleanup(() => dialog.close());

  return (
    <dialog
      ref={dialog}
      aria-labelledby={title}
      onCancel={(event) => {
        event.preventDefault();
        void props.call.end(false);
      }}
    >
      <h2 id={title}>{props.payload.title}</h2>
      <button onClick={() => void props.call.end(false)}>Keep it</button>
      <button onClick={() => void props.call.end(true)}>
        {props.payload.action}
      </button>
    </dialog>
  );
}

export const confirm = layerOptions<Question, boolean>({
  key: ["confirm"],
  component: ConfirmDialog,
});
