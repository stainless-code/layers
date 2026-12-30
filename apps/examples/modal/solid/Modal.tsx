import { createUniqueId, onCleanup, onMount } from "solid-js";
import type { ParentProps } from "solid-js";

export function Modal(
  props: ParentProps<{ title: string; onClose: () => void }>,
) {
  let dialog!: HTMLDialogElement;
  const id = createUniqueId();

  onMount(() => dialog.showModal());
  onCleanup(() => dialog.close());

  return (
    <dialog
      ref={dialog}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        props.onClose();
      }}
    >
      <h2 id={id}>{props.title}</h2>
      {props.children}
    </dialog>
  );
}
