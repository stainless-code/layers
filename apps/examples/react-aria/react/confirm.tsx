import { layerOptions } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";
import {
  Button,
  Dialog,
  Heading,
  Modal,
  ModalOverlay,
} from "react-aria-components";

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
    <ModalOverlay
      className="backdrop"
      isOpen={transition !== "exiting"}
      onOpenChange={(isOpen) => {
        if (!isOpen) void call.end(false);
      }}
    >
      <Modal className="popup">
        <Dialog role="alertdialog">
          <Heading slot="title">{payload.title}</Heading>
          <Button autoFocus onPress={() => void call.end(false)}>
            Keep it
          </Button>
          <Button onPress={() => void call.end(true)}>{payload.action}</Button>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}

export const confirm = layerOptions<Question, boolean>({
  key: ["confirm"],
  component: ConfirmDialog,
  exitingDelay: 200,
});
