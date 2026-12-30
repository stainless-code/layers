import { layerOptions } from "@stainless-code/preact-layers";
import type { LayerComponentProps } from "@stainless-code/preact-layers";

import { Modal } from "./Modal";

type Answer = "save" | "discard" | "stay";

function LeaveDialog({ call }: LayerComponentProps<undefined, Answer>) {
  return (
    <Modal title="Save your changes?" onClose={() => void call.end("stay")}>
      <button onClick={() => void call.end("stay")}>Stay here</button>
      <button onClick={() => void call.end("discard")}>Don’t save</button>
      <button onClick={() => void call.end("save")}>Save</button>
    </Modal>
  );
}

export const leave = layerOptions<undefined, Answer>({
  key: ["leave"],
  component: LeaveDialog,
});
