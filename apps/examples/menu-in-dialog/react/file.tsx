import { layerOptions, useLayerGroup } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";
import { useState } from "react";
import type { MouseEvent } from "react";

import { menu } from "./menu";
import { Modal } from "./Modal";

function FileDialog({ call, payload }: LayerComponentProps<{ name: string }>) {
  const inside = useLayerGroup(call);
  const [status, setStatus] = useState("Nothing chosen yet.");

  async function choose(event: MouseEvent<HTMLButtonElement>) {
    const choice = await inside.open({
      ...menu,
      payload: { button: event.currentTarget, items: ["Rename", "Copy"] },
    });
    setStatus(choice ? `You chose ${choice}.` : "You closed the menu.");
  }

  return (
    <Modal title={payload.name} onClose={() => void call.end()}>
      <button aria-haspopup="menu" onClick={choose}>
        Actions
      </button>
      <p role="status">{status}</p>
      <inside.Outlet />
    </Modal>
  );
}

export const file = layerOptions({ key: ["file"], component: FileDialog });
