import {
  layerOptions,
  StackOutlet,
  StackProvider,
  useLayer,
} from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";
import { useLayoutEffect, useRef } from "react";

import "./panel.css";

// #region code
function Panel({ call, transition }: LayerComponentProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="panel"
      data-transition={transition}
      aria-label="Panel"
      onTransitionEnd={(event) => {
        if (event.target === event.currentTarget) call.settle();
      }}
      onCancel={(event) => {
        event.preventDefault();
        void call.end();
      }}
    >
      <button onClick={() => void call.end()}>Close</button>
    </dialog>
  );
}

export const panel = layerOptions({
  key: ["panel"],
  component: Panel,
  exitingDelay: 1000,
});
// #endregion

function Page() {
  const layer = useLayer(panel);
  return <button onClick={() => void layer.open(undefined)}>Open</button>;
}

export default function App() {
  return (
    <StackProvider>
      <Page />
      <StackOutlet />
    </StackProvider>
  );
}
