import { Dialog } from "@base-ui/react/dialog";
import { layerOptions, useLayerGroup } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";

import { confirm } from "./confirm";

type Answer = "deleted" | undefined;

function SettingsDrawer({
  call,
  payload,
  transition,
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
    <Dialog.Root
      open={transition !== "exiting"}
      onOpenChange={(open) => {
        if (!open) void call.end();
      }}
      onOpenChangeComplete={(open) => {
        if (!open) call.settle();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="backdrop" />
        <Dialog.Popup className="popup drawer">
          <Dialog.Title>Settings of {payload.project}</Dialog.Title>
          <button onClick={remove}>Delete project</button>
          <Dialog.Close>Close</Dialog.Close>
          <inside.Outlet />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export const settings = layerOptions<{ project: string }, Answer>({
  key: ["settings"],
  component: SettingsDrawer,
  exitingDelay: 1000,
});
