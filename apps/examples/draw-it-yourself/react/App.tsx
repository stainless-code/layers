import { StackProvider, useLayer } from "@stainless-code/react-layers";
import { useState } from "react";

import { note, Notes } from "./notes";

function Page() {
  const { open } = useLayer(note);
  const [count, setCount] = useState(1);

  return (
    <button
      onClick={() => {
        void open({ text: `Note ${count}` });
        setCount(count + 1);
      }}
    >
      New note
    </button>
  );
}

export default function App() {
  return (
    <StackProvider>
      <Page />
      <Notes />
    </StackProvider>
  );
}
