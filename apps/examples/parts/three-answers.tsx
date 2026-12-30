import { layerOptions } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";

// #region code
type Choice = "save" | "discard" | "stay";

function LeaveDialog({ call }: LayerComponentProps<undefined, Choice>) {
  return (
    <dialog open aria-label="Save your changes?">
      <button onClick={() => void call.end("stay")}>Stay here</button>
      <button onClick={() => void call.end("discard")}>Don’t save</button>
      <button onClick={() => void call.end("save")}>Save</button>
    </dialog>
  );
}

export const leave = layerOptions<undefined, Choice>({
  key: ["leave"],
  component: LeaveDialog,
});
// #endregion
