import { StackOutlet, StackProvider } from "@stainless-code/react-layers";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { DeleteButton as ByHand } from "./by-hand";
import { DeleteButton as WithLayers } from "./with-layers";

createRoot(document.querySelector("#app")!).render(
  <StrictMode>
    <StackProvider>
      <section aria-label="By hand">
        <ByHand project={{ id: "one", name: "One" }} />
      </section>
      <section aria-label="With Layers">
        <WithLayers project={{ id: "two", name: "Two" }} />
      </section>
      <StackOutlet />
    </StackProvider>
  </StrictMode>,
);
