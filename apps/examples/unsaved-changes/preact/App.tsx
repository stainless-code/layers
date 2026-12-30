import {
  StackOutlet,
  StackProvider,
  useLayer,
} from "@stainless-code/preact-layers";
import { useState } from "preact/hooks";

import { leave } from "./leave";

function Letter() {
  const dialog = useLayer(leave);
  const [saved, setSaved] = useState("Dear Ada,");
  const [text, setText] = useState(saved);
  const [isWriting, setIsWriting] = useState(true);

  async function goToInbox() {
    if (text !== saved) {
      const answer = await dialog.open(undefined);
      if (answer === "stay") return;
      if (answer === "save") setSaved(text);
      else setText(saved);
    }
    setIsWriting(false);
  }

  if (!isWriting) {
    return (
      <>
        <p role="status">In your inbox: {saved}</p>
        <button onClick={() => setIsWriting(true)}>Write</button>
      </>
    );
  }
  return (
    <>
      <label>
        Your letter{" "}
        <input
          value={text}
          onInput={(event) => setText(event.currentTarget.value)}
        />
      </label>
      <button onClick={goToInbox}>Inbox</button>
    </>
  );
}

export default function App() {
  return (
    <StackProvider>
      <Letter />
      <StackOutlet />
    </StackProvider>
  );
}
