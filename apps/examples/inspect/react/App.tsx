import {
  StackOutlet,
  StackProvider,
  useLayer,
} from "@stainless-code/react-layers";
import { layersDevtoolsPlugin } from "@stainless-code/react-layers-devtools";
import { TanStackDevtools } from "@tanstack/react-devtools";

import { confirm } from "../../confirm-dialog/react/confirm";

function Page() {
  const dialog = useLayer(confirm);
  return (
    <button
      onClick={() =>
        void dialog.open({ title: "Delete it?", action: "Delete" })
      }
    >
      Delete
    </button>
  );
}

// #region code
export default function App() {
  return (
    <StackProvider>
      <Page />
      <StackOutlet />
      {import.meta.env.DEV && (
        <TanStackDevtools plugins={[layersDevtoolsPlugin()]} />
      )}
    </StackProvider>
  );
}
// #endregion
