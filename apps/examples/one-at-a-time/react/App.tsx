import {
  LayerClient,
  StackOutlet,
  StackProvider,
  useLayer,
} from "@stainless-code/react-layers";

import { message } from "./message";

const client = new LayerClient({
  defaultStackOptions: { messages: { scope: { strategy: "serial" } } },
});

function Morning() {
  const { open } = useLayer(message);

  function start() {
    void open({ text: "Your backup is done." });
    void open({ text: "Ada shared a file with you." });
    void open({ text: "Your plan ends tomorrow." });
  }

  return <button onClick={start}>Send three messages</button>;
}

export default function App() {
  return (
    <StackProvider client={client}>
      <Morning />
      <StackOutlet stack="messages" />
    </StackProvider>
  );
}
