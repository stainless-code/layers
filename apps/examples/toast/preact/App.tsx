import {
  StackOutlet,
  StackProvider,
  useLayer,
} from "@stainless-code/preact-layers";
import { useState } from "preact/hooks";

import { toast } from "./toast";

function Inbox() {
  const { open } = useLayer(toast);
  const [letters, setLetters] = useState(3);

  async function archive() {
    setLetters((count) => count - 1);
    const undo = await open({ text: "Letter archived" });
    if (undo) setLetters((count) => count + 1);
  }

  return (
    <>
      <button onClick={archive} disabled={letters === 0}>
        Archive a letter
      </button>
      <p role="status">Letters in your inbox: {letters}.</p>
    </>
  );
}

export default function App() {
  return (
    <StackProvider>
      <Inbox />
      <div class="toasts" aria-live="polite">
        <StackOutlet stack="toasts" />
      </div>
    </StackProvider>
  );
}
