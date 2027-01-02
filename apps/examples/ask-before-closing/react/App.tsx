import {
  StackOutlet,
  StackProvider,
  useLayer,
} from "@stainless-code/react-layers";
import { useState } from "react";

import { rename } from "./rename";

function Profile() {
  const dialog = useLayer(rename);
  const [name, setName] = useState("Ada");

  async function change() {
    const answer = await dialog.open({ name });
    if (answer !== undefined) setName(answer);
  }

  return (
    <>
      <button onClick={change}>Change name</button>
      <p role="status">Your name is {name}.</p>
    </>
  );
}

export default function App() {
  return (
    <StackProvider>
      <Profile />
      <StackOutlet />
    </StackProvider>
  );
}
