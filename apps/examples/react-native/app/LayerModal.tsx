import { StackOutlet, useStackHandles } from "@stainless-code/react-layers";
import { Modal } from "react-native";

/** One Modal for all layers, because iOS shows only one at a time. */
export function LayerModal() {
  const { states, getCall } = useStackHandles();
  const top = states.at(-1);

  return (
    <Modal
      transparent
      visible={top !== undefined}
      onRequestClose={() => {
        if (top) void getCall(top).end(undefined);
      }}
    >
      <StackOutlet />
    </Modal>
  );
}
