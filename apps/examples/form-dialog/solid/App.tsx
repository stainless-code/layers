import {
  LayerClient,
  LayerClientContext,
  StackOutlet,
  useLayer,
} from "@stainless-code/solid-layers";
import { createSignal } from "solid-js";

import { invite } from "./invite";

function Team() {
  const dialog = useLayer(invite);
  const [status, setStatus] = createSignal("Nobody is invited yet.");

  async function add() {
    const person = await dialog.open({ team: "Design" });
    if (person) setStatus(`${person.email} is invited as ${person.role}.`);
  }

  return (
    <>
      <button onClick={add}>Invite someone</button>
      <p role="status">{status()}</p>
    </>
  );
}

export default function App() {
  return (
    <LayerClientContext.Provider value={new LayerClient()}>
      <Team />
      <StackOutlet />
    </LayerClientContext.Provider>
  );
}
