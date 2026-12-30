import { layerOptions } from "@stainless-code/solid-layers";
import type { LayerComponentProps } from "@stainless-code/solid-layers";

import { Modal } from "./Modal";

interface Step {
  title: string;
  text: string;
}
type Answer = "next" | "skip";

function StepDialog(props: LayerComponentProps<Step, Answer>) {
  return (
    <Modal
      title={props.payload.title}
      onClose={() => void props.call.end("skip")}
    >
      <p>{props.payload.text}</p>
      <button onClick={() => void props.call.end("skip")}>Skip the rest</button>
      <button onClick={() => void props.call.end("next")}>Next</button>
    </Modal>
  );
}

export const step = layerOptions<Step, Answer>({
  stack: "tour",
  key: ["step"],
  component: StepDialog,
});
