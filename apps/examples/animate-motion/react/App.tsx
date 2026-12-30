import {
  StackOutlet,
  StackProvider,
  useLayer,
} from "@stainless-code/react-layers";
import { MotionConfig } from "motion/react";

import { hello } from "./hello";

function Page() {
  const dialog = useLayer(hello);
  return <button onClick={() => void dialog.open(undefined)}>Say hello</button>;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <StackProvider>
        <Page />
        <StackOutlet />
      </StackProvider>
    </MotionConfig>
  );
}
