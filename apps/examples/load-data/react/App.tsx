import {
  StackOutlet,
  StackProvider,
  useLayer,
} from "@stainless-code/react-layers";

import { personLayer } from "./person";

function People() {
  const person = useLayer(personLayer);

  return (
    <button onClick={() => person.open({ id: "ada" }).catch(() => {})}>
      Who is Ada?
    </button>
  );
}

export default function App() {
  return (
    <StackProvider>
      <People />
      <StackOutlet />
    </StackProvider>
  );
}
