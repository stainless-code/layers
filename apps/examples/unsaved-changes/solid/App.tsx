import {
  LayerClient,
  LayerClientContext,
  StackOutlet,
  useLayer,
} from "@stainless-code/solid-layers";
import { createSignal, Show } from "solid-js";

import { leave } from "./leave";

function Letter() {
  const dialog = useLayer(leave);
  const [saved, setSaved] = createSignal("Dear Ada,");
  const [text, setText] = createSignal(saved());
  const [isWriting, setIsWriting] = createSignal(true);

  async function goToInbox() {
    if (text() !== saved()) {
      const answer = await dialog.open(undefined);
      if (answer === "stay") return;
      if (answer === "save") setSaved(text());
      else setText(saved());
    }
    setIsWriting(false);
  }

  return (
    <Show
      when={isWriting()}
      fallback={
        <>
          <p role="status">In your inbox: {saved()}</p>
          <button onClick={() => setIsWriting(true)}>Write</button>
        </>
      }
    >
      <label>
        Your letter{" "}
        <input
          value={text()}
          onInput={(event) => setText(event.currentTarget.value)}
        />
      </label>
      <button onClick={goToInbox}>Inbox</button>
    </Show>
  );
}

export default function App() {
  return (
    <LayerClientContext.Provider value={new LayerClient()}>
      <Letter />
      <StackOutlet />
    </LayerClientContext.Provider>
  );
}
