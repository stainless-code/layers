import {
  StackOutlet,
  StackProvider,
  useLayer,
} from "@stainless-code/react-layers";
import { useState } from "react";

import { person } from "./person";
import { unprotected } from "./unprotected";

// What a server sends when nobody has checked it.
const broken = {} as { name: string };

function People() {
  const safe = useLayer(person);
  const unsafe = useLayer(unprotected);
  const [status, setStatus] = useState("Nobody asked yet.");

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
      <p role="status">{status}</p>
    </>
  );
}

export default function App() {
  return (
    <StackProvider>
      <People />
      <StackOutlet />
    </StackProvider>
  );
}
