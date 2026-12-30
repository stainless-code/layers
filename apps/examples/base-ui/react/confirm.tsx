import { AlertDialog } from "@base-ui/react/alert-dialog";
import { layerOptions } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";

interface Question {
  title: string;
  action: string;
}

function ConfirmDialog({
  call,
  payload,
  transition,
}: LayerComponentProps<Question, boolean>) {
  return (
    <AlertDialog.Root
      open={transition !== "exiting"}
      onOpenChange={(open) => {
        if (!open) void call.end(false);
      }}
      onOpenChangeComplete={(open) => {
        if (!open) call.settle();
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="backdrop" />
        <AlertDialog.Popup className="popup">
          <AlertDialog.Title>{payload.title}</AlertDialog.Title>
          <button onClick={() => void call.end(false)}>Keep it</button>
          <button onClick={() => void call.end(true)}>{payload.action}</button>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

export const confirm = layerOptions<Question, boolean>({
  key: ["confirm"],
  component: ConfirmDialog,
  exitingDelay: 1000,
});
