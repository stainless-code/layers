import {
  StackOutlet,
  StackProvider,
  useLayer,
} from "@stainless-code/preact-layers";
import { useState } from "preact/hooks";

import { invite } from "./invite";

function Team() {
  const dialog = useLayer(invite);
  const [status, setStatus] = useState("Nobody is invited yet.");

  async function add() {
    const person = await dialog.open({ team: "Design" });
    if (person) setStatus(`${person.email} is invited as ${person.role}.`);
  }

  return (
    <>
      <button onClick={add}>Invite someone</button>
      <p role="status">{status}</p>
    </>
  );
}

export default function App() {
  return (
    <StackProvider>
      <Team />
      <StackOutlet />
    </StackProvider>
  );
}
