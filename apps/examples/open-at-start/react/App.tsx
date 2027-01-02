import { StackOutlet, StackProvider } from "@stainless-code/react-layers";

import { Page } from "./welcome";

export default function App() {
  return (
    <StackProvider>
      <Page />
      <StackOutlet />
    </StackProvider>
  );
}
