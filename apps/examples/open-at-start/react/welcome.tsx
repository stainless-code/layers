import { layerOptions, useLayer } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";
import { useEffect } from "react";

import { Modal } from "./Modal";

function WelcomeDialog({ call }: LayerComponentProps<void>) {
  return (
    <Modal title="Welcome" onClose={() => void call.end()}>
      <button onClick={() => void call.end()}>Start</button>
    </Modal>
  );
}

const welcome = layerOptions({
  key: ["welcome"],
  component: WelcomeDialog,
  upsert: true,
});

export function Page() {
  const { open } = useLayer(welcome);

  useEffect(() => {
    void open();
  }, []);

  return <h1>My projects</h1>;
}
