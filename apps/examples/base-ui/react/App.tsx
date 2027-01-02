import {
  StackOutlet,
  StackProvider,
  useLayer,
} from "@stainless-code/react-layers";
import { useState } from "react";

import { settings } from "./settings";

import "./styles.css";

function Project() {
  const drawer = useLayer(settings);
  const [status, setStatus] = useState("The project is here.");

  async function open() {
    const answer = await drawer.open({ project: "Website" });
    if (answer === "deleted") setStatus("The project is deleted.");
  }

  return (
    <>
      <button onClick={open}>Settings</button>
      <p role="status">{status}</p>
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
