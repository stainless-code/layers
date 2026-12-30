import { layerOptions } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";

import { Modal } from "./Modal";

function PhotoDialog({ call, payload }: LayerComponentProps<{ id: string }>) {
  return (
    <Modal title={`Photo ${payload.id}`} onClose={() => void call.end()}>
      <button onClick={() => void call.end()}>Close</button>
    </Modal>
  );
}

export const photo = layerOptions<{ id: string }>({
  key: ["photo"],
  component: PhotoDialog,
});
