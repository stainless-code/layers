import {
  LayerClient,
  LayerClientContext,
  StackOutlet,
  useLayer,
} from "@stainless-code/solid-layers";
import { createSignal } from "solid-js";

import { menu } from "./menu";

function File() {
  const { open } = useLayer(menu);
  const [status, setStatus] = createSignal("Nothing chosen yet.");

  async function choose(event: { currentTarget: HTMLButtonElement }) {
    const choice = await open({
      button: event.currentTarget,
      items: ["Rename", "Copy", "Delete"],
    });
    setStatus(choice ? `You chose ${choice}.` : "You closed the menu.");
  }

  return (
    <>
      <button aria-haspopup="menu" onClick={choose}>
        Actions
      </button>
      <p role="status">{status()}</p>
    </>
  );
}

export default function App() {
  return (
    <LayerClientContext.Provider value={new LayerClient()}>
      <File />
      <StackOutlet />
    </LayerClientContext.Provider>
  );
}
