import { layerOptions, useLayerGroup } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";
import {
  Button,
  Dialog,
  Heading,
  Modal,
  ModalOverlay,
} from "react-aria-components";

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
    <ModalOverlay
      className="backdrop"
      isDismissable
      isOpen={transition !== "exiting"}
      onOpenChange={(isOpen) => {
        if (!isOpen) void call.end();
      }}
    >
      <Modal className="popup drawer">
        <Dialog>
          <Heading slot="title">Settings of {payload.project}</Heading>
          <Button onPress={remove}>Delete project</Button>
          <Button onPress={() => void call.end()}>Close</Button>
          <inside.Outlet />
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}

export const settings = layerOptions<{ project: string }, Answer>({
  key: ["settings"],
  component: SettingsDrawer,
  exitingDelay: 200,
});
