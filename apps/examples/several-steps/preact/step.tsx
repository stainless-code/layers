import { layerOptions } from "@stainless-code/preact-layers";
import type { LayerComponentProps } from "@stainless-code/preact-layers";

import { Modal } from "./Modal";

interface Step {
  title: string;
  text: string;
}
type Answer = "next" | "skip";

function StepDialog({ call, payload }: LayerComponentProps<Step, Answer>) {
  return (
    <Modal title={payload.title} onClose={() => void call.end("skip")}>
      <p>{payload.text}</p>
      <button onClick={() => void call.end("skip")}>Skip the rest</button>
      <button onClick={() => void call.end("next")}>Next</button>
    </Modal>
  );
}

export const step = layerOptions<Step, Answer>({
  stack: "tour",
  key: ["step"],
  component: StepDialog,
});
