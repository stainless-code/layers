import { layerOptions } from "@stainless-code/preact-layers";
import type { LayerComponentProps } from "@stainless-code/preact-layers";
import { useId, useLayoutEffect, useRef } from "preact/hooks";

interface Question {
  title: string;
  action: string;
}

function ConfirmDialog({
  call,
  payload,
}: LayerComponentProps<Question, boolean>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={title}
      onCancel={(event) => {
        event.preventDefault();
        void call.end(false);
      }}
    >
      <h2 id={title}>{payload.title}</h2>
      <button onClick={() => void call.end(false)}>Keep it</button>
      <button onClick={() => void call.end(true)}>{payload.action}</button>
    </dialog>
  );
}

export const confirm = layerOptions<Question, boolean>({
  key: ["confirm"],
  component: ConfirmDialog,
});
