import { layerOptions, useLayerGroup } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";

import { confirm } from "./confirm";
import { Modal } from "./Modal";

type Answer = "deleted" | undefined;

function SettingsDialog({
  call,
  payload,
}: LayerComponentProps<{ project: string }, Answer>) {
  const inside = useLayerGroup(call);

  async function remove() {
    const ok = await inside.open({
      ...confirm,
      payload: { title: `Delete ${payload.project}?`, action: "Delete" },
    });
    if (ok) void call.end("deleted");
  }

  return (
    <Modal title="Settings" onClose={() => void call.end()}>
      <button onClick={remove}>Delete project</button>
      <button onClick={() => void call.end()}>Close</button>
      <inside.Outlet />
    </Modal>
  );
}

export const settings = layerOptions<{ project: string }, Answer>({
  key: ["settings"],
  component: SettingsDialog,
});
