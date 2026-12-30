import { layerOptions } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";
import { AlertDialog } from "radix-ui";

import { useOpener } from "./use-opener";

interface Question {
  title: string;
  action: string;
}

function ConfirmDialog({
  call,
  payload,
  transition,
}: LayerComponentProps<Question, boolean>) {
  const returnFocus = useOpener();

  return (
    <AlertDialog.Root
      open={transition !== "exiting"}
      onOpenChange={(open) => {
        if (!open) void call.end(false);
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="backdrop" />
        <AlertDialog.Content
          className="popup"
          aria-describedby={undefined}
          onCloseAutoFocus={returnFocus}
        >
          <AlertDialog.Title>{payload.title}</AlertDialog.Title>
          <AlertDialog.Cancel>Keep it</AlertDialog.Cancel>
          <button onClick={() => void call.end(true)}>{payload.action}</button>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

export const confirm = layerOptions<Question, boolean>({
  key: ["confirm"],
  component: ConfirmDialog,
  exitingDelay: 200,
});
