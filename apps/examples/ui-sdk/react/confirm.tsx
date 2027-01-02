import { layerOptions } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogContent,
  AlertDialogTitle,
} from "@ui-sdk/react/alert-dialog";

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
    <AlertDialog
      open={transition === "settled"}
      onOpenChange={(open) => {
        if (!open) void call.end(false);
      }}
      onOpenChangeComplete={(open) => {
        if (!open) call.settle();
      }}
    >
      <AlertDialogBackdrop className="backdrop" />
      <AlertDialogContent className="popup">
        <AlertDialogTitle>{payload.title}</AlertDialogTitle>
        <button onClick={() => void call.end(false)}>Keep it</button>
        <button onClick={() => void call.end(true)}>{payload.action}</button>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export const confirm = layerOptions({
  key: ["confirm"],
  component: ConfirmDialog,
  enteringDelay: 1,
  exitingDelay: 1000,
});
