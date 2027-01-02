import {
  layerOptions,
  StackOutlet,
  StackProvider,
  useLayer,
} from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";
import { useState } from "react";

import { Modal } from "./Modal";
import { toast } from "./toast";
import { Toasts } from "./Toasts";

function Letter({ call, payload }: LayerComponentProps<{ from: string }>) {
  const { open } = useLayer(toast);
  const [isArchived, setIsArchived] = useState(false);

  async function archive() {
    setIsArchived(true);
    const undo = await open({ text: "Letter archived" });
    if (undo) setIsArchived(false);
  }

  return (
    <Modal title={`A letter from ${payload.from}`} onClose={() => call.end()}>
      <p role="status">{isArchived ? "In the archive" : "In your inbox"}</p>
      <button onClick={archive} disabled={isArchived}>
        Archive
      </button>
      <button onClick={() => call.end()}>Close</button>
    </Modal>
  );
}

const letter = layerOptions({ key: ["letter"], component: Letter });

function Inbox() {
  const { open } = useLayer(letter);
  return (
    <button onClick={() => void open({ from: "Ada" })}>Read the letter</button>
  );
}

export default function App() {
  return (
    <StackProvider>
      <Inbox />
      <StackOutlet />
      <Toasts />
    </StackProvider>
  );
}
