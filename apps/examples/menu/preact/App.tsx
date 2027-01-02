import {
  StackOutlet,
  StackProvider,
  useLayer,
} from "@stainless-code/preact-layers";
import type { TargetedMouseEvent } from "preact";
import { useState } from "preact/hooks";

import { menu } from "./menu";

function File() {
  const { open } = useLayer(menu);
  const [status, setStatus] = useState("Nothing chosen yet.");

  async function choose(event: TargetedMouseEvent<HTMLButtonElement>) {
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
      <p role="status">{status}</p>
    </>
  );
}

export default function App() {
  return (
    <StackProvider>
      <File />
      <StackOutlet />
    </StackProvider>
  );
}
