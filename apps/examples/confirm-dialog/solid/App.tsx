import {
  LayerClient,
  LayerClientContext,
  StackOutlet,
  useLayer,
} from "@stainless-code/solid-layers";
import { createSignal } from "solid-js";

import { confirm } from "./confirm";

function Project() {
  const dialog = useLayer(confirm);
  const [status, setStatus] = createSignal("The project is here.");

  async function remove() {
    const ok = await dialog.open({
      title: "Delete this project?",
      action: "Delete",
    });
    setStatus(ok ? "The project is deleted." : "You kept the project.");
  }

  return (
    <>
      <button onClick={remove}>Delete project</button>
      <p role="status">{status()}</p>
    </>
  );
}

export default function App() {
  return (
    <LayerClientContext.Provider value={new LayerClient()}>
      <Project />
      <StackOutlet />
    </LayerClientContext.Provider>
  );
}
