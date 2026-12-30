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
        // A dialog or a file field inside of this one sends it, too.
        if (event.target !== event.currentTarget) return;
        if (!event.cancelable) return;
        event.preventDefault();
        props.onClose();
      }}
      // The browser can be stopped once. When it closes the dialog anyway, open it again and ask.
      onClose={() => {
        if (!dialog.isConnected || dialog.open) return;
        dialog.showModal();
        props.onClose();
      }}
    >
      <h2 id={id}>{props.title}</h2>
      {props.children}
    </dialog>
  );
}
