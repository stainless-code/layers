import { layerOptions, useQueuedStack } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";

import { Modal } from "./Modal";

function MessageDialog({
  call,
  payload,
}: LayerComponentProps<{ text: string }>) {
  const waiting = useQueuedStack({
    stack: "messages",
    select: (layers) => layers.length,
  });

  return (
    <Modal title={payload.text} onClose={() => void call.end()}>
      <p>{waiting === 0 ? "This is the last one." : `${waiting} more`}</p>
      <button onClick={() => void call.end()}>OK</button>
    </Modal>
  );
}

export const message = layerOptions<{ text: string }>({
  stack: "messages",
  key: ["message"],
  component: MessageDialog,
});
