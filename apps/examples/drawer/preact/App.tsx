import {
  StackOutlet,
  StackProvider,
  useLayer,
} from "@stainless-code/preact-layers";
import { useState } from "preact/hooks";

import { chooseFilter } from "./filter";

function Tasks() {
  const drawer = useLayer(chooseFilter);
  const [filter, setFilter] = useState<"all" | "open" | "done">("all");

  return (
    <>
      <button onClick={async () => setFilter(await drawer.open({ filter }))}>
        Filter
      </button>
      <p role="status">You see {filter} tasks.</p>
    </>
  );
}

export default function App() {
  return (
    <StackProvider>
      <Tasks />
      <StackOutlet />
    </StackProvider>
  );
}
