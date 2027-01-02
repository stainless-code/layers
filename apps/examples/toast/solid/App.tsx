import {
  LayerClient,
  LayerClientContext,
  StackOutlet,
  useLayer,
} from "@stainless-code/solid-layers";
import { createSignal } from "solid-js";

import { toast } from "./toast";

function Inbox() {
  const { open } = useLayer(toast);
  const [letters, setLetters] = createSignal(3);

  async function archive() {
    setLetters((count) => count - 1);
    const undo = await open({ text: "Letter archived" });
    if (undo) setLetters((count) => count + 1);
  }

  return (
    <>
      <button onClick={archive} disabled={letters() === 0}>
        Archive a letter
      </button>
      <p role="status">Letters in your inbox: {letters()}.</p>
    </>
  );
}

export default function App() {
  return (
    <LayerClientContext.Provider value={new LayerClient()}>
      <Inbox />
      <div class="toasts" aria-live="polite">
        <StackOutlet stack="toasts" />
      </div>
    </LayerClientContext.Provider>
  );
}
