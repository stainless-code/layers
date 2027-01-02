import {
  LayerClient,
  LayerClientContext,
  StackOutlet,
  useLayer,
} from "@stainless-code/solid-layers";
import { createSignal } from "solid-js";

import { chooseFilter } from "./filter";

function Tasks() {
  const drawer = useLayer(chooseFilter);
  const [filter, setFilter] = createSignal<"all" | "open" | "done">("all");

  async function choose() {
    setFilter(await drawer.open({ filter: filter() }));
  }

  return (
    <>
      <button onClick={choose}>Filter</button>
      <p role="status">You see {filter()} tasks.</p>
    </>
  );
}

export default function App() {
  return (
    <LayerClientContext.Provider value={new LayerClient()}>
      <Tasks />
      <StackOutlet />
    </LayerClientContext.Provider>
  );
}
