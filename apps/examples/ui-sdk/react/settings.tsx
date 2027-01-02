import { layerOptions, useLayerGroup } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
} from "@ui-sdk/react/drawer";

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
    <Drawer
      side="right"
      open={transition === "settled"}
      onOpenChange={(open) => {
        if (!open) void call.end();
      }}
      onOpenChangeComplete={(open) => {
        if (!open) call.settle();
      }}
    >
      <DrawerBackdrop className="backdrop" />
      <DrawerContent className="popup drawer">
        <DrawerTitle>Settings of {payload.project}</DrawerTitle>
        <button onClick={remove}>Delete project</button>
        <DrawerClose>Close</DrawerClose>
        <inside.Outlet />
      </DrawerContent>
    </Drawer>
  );
}

export const settings = layerOptions({
  key: ["settings"],
  component: SettingsDrawer,
  enteringDelay: 1,
  exitingDelay: 1000,
});
