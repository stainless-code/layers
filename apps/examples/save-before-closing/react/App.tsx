import {
  StackOutlet,
  StackProvider,
  useLayer,
} from "@stainless-code/react-layers";
import { useState } from "react";

import { rename } from "./rename";

function Project() {
  const dialog = useLayer(rename);
  const [name, setName] = useState("Website");

  async function change() {
    const saved = await dialog.open({ name });
    if (saved !== undefined) setName(saved);
  }

  return (
    <>
      <button onClick={change}>Rename</button>
      <p role="status">{`The project is called ${name}.`}</p>
    </>
  );
}

export default function App() {
  return (
    <StackProvider>
      <Project />
      <StackOutlet />
    </StackProvider>
  );
}
