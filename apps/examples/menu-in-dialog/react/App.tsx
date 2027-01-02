import {
  StackOutlet,
  StackProvider,
  useLayer,
} from "@stainless-code/react-layers";

import { file } from "./file";

function Files() {
  const { open } = useLayer(file);
  return (
    <button onClick={() => void open({ name: "Report" })}>
      Open the report
    </button>
  );
}

export default function App() {
  return (
    <StackProvider>
      <Files />
      <StackOutlet />
    </StackProvider>
  );
}
