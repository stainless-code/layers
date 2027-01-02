import { layerOptions } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";
import { motion } from "motion/react";
import { useLayoutEffect, useRef } from "react";

function HelloDialog({ call, transition }: LayerComponentProps<void>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const isLeaving = transition === "exiting";

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <motion.dialog
      ref={dialog}
      aria-label="Hello"
      initial={{ opacity: 0, y: 40 }}
      animate={isLeaving ? { opacity: 0, y: 40 } : { opacity: 1, y: 0 }}
      onAnimationComplete={() => {
        if (isLeaving) call.settle();
      }}
      onCancel={(event) => {
        event.preventDefault();
        void call.end();
      }}
    >
      <button onClick={() => void call.end()}>Close</button>
    </motion.dialog>
  );
}

export const hello = layerOptions({
  key: ["hello"],
  component: HelloDialog,
  exitingDelay: 1000,
});
