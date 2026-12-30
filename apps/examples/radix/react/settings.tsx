import { layerOptions, useLayerGroup } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";
import { Dialog } from "radix-ui";

import { confirm } from "./confirm";
import { useOpener } from "./use-opener";

type Answer = "deleted" | undefined;

function SettingsDrawer({
  call,
  payload,
  transition,
}: LayerComponentProps<{ project: string }, Answer>) {
  const inside = useLayerGroup(call);
  const returnFocus = useOpener();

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
    >
      <Dialog.Portal>
        <Dialog.Overlay className="backdrop" />
        <Dialog.Content
          className="popup drawer"
          aria-describedby={undefined}
          onCloseAutoFocus={returnFocus}
        >
          <Dialog.Title>Settings of {payload.project}</Dialog.Title>
          <button onClick={remove}>Delete project</button>
          <Dialog.Close>Close</Dialog.Close>
          <inside.Outlet />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export const settings = layerOptions<{ project: string }, Answer>({
  key: ["settings"],
  component: SettingsDrawer,
  exitingDelay: 200,
});
