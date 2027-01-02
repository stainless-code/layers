import {
  LayerClient,
  LayerClientContext,
  StackOutlet,
  useLayer,
} from "@stainless-code/solid-layers";
import { createSignal } from "solid-js";

import { step } from "./step";

const client = new LayerClient({
  defaultStackOptions: { tour: { scope: { strategy: "serial" } } },
});

const steps = [
  { title: "Welcome", text: "This is where your projects are." },
  { title: "Search", text: "Press / to find one." },
  { title: "Share", text: "Invite somebody with the button on top." },
];

function Tour() {
  const dialog = useLayer(step);
  const [status, setStatus] = createSignal("Three steps are waiting.");

  async function start() {
    const answers = steps.map((payload) => dialog.open(payload));
    let seen = 0;
    for (const answer of answers) {
      if ((await answer) === "next") seen += 1;
      else await dialog.stack.dismissAll("skip");
    }
    setStatus(`You saw ${seen} of ${steps.length} steps.`);
  }

  return (
    <>
      <button onClick={start}>Start the tour</button>
      <p role="status">{status()}</p>
    </>
  );
}

export default function App() {
  return (
    <LayerClientContext.Provider value={client}>
      <Tour />
      <StackOutlet stack="tour" />
    </LayerClientContext.Provider>
  );
}
