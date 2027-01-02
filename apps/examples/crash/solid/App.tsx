import {
  LayerClient,
  LayerClientContext,
  StackOutlet,
  useLayer,
} from "@stainless-code/solid-layers";
import { createSignal } from "solid-js";

import { person, unprotected } from "./person";

// What a server sends when nobody has checked it.
const broken = {} as { name: string };

function People() {
  const safe = useLayer(person);
  const unsafe = useLayer(unprotected);
  const [status, setStatus] = createSignal("Nobody asked yet.");

  async function show(answer: Promise<boolean>) {
    setStatus("Waiting.");
    setStatus((await answer) ? "You saw it." : "It couldn’t be shown.");
  }

  return (
    <>
      <button onClick={() => void show(safe.open({ name: "Ada" }))}>Ada</button>
      <button onClick={() => void show(safe.open(broken))}>Protected</button>
      <button onClick={() => void show(unsafe.open(broken))}>
        Unprotected
      </button>
      <p role="status">{status()}</p>
    </>
  );
}

export default function App() {
  return (
    <LayerClientContext.Provider value={new LayerClient()}>
      <People />
      <StackOutlet />
    </LayerClientContext.Provider>
  );
}
