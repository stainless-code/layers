import { StackOutlet, StackProvider } from "@stainless-code/react-layers";
import { useState } from "react";

import { client } from "./layers";
import { removeProject } from "./projects";

function Projects() {
  const [names, setNames] = useState(["Website", "Shop"]);

  return (
    <>
      <button onClick={async () => setNames(await removeProject("Shop"))}>
        Delete the shop
      </button>
      <p role="status">Projects: {names.join(", ")}</p>
    </>
  );
}

export default function App() {
  return (
    <StackProvider client={client}>
      <Projects />
      <StackOutlet />
    </StackProvider>
  );
}
