import { layerOptions } from "@stainless-code/solid-layers";
import type { LayerComponentProps } from "@stainless-code/solid-layers";

import { Modal } from "./Modal";

type Answer = "save" | "discard" | "stay";

function LeaveDialog(props: LayerComponentProps<undefined, Answer>) {
  return (
    <Modal
      title="Save your changes?"
      onClose={() => void props.call.end("stay")}
    >
      <button onClick={() => void props.call.end("stay")}>Stay here</button>
      <button onClick={() => void props.call.end("discard")}>Don’t save</button>
      <button onClick={() => void props.call.end("save")}>Save</button>
    </Modal>
  );
}

export const leave = layerOptions<undefined, Answer>({
  key: ["leave"],
  component: LeaveDialog,
});
