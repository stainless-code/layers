import {
  createLayer,
  LayerClient,
  StackOutlet,
  StackProvider,
} from "@stainless-code/react-layers";
import type { ReactNode } from "react";

import { confirm } from "../confirm-dialog/react/confirm";

declare const api: { removeProject: (id: string) => Promise<void> };

// #region code
export const client = new LayerClient();
const dialog = createLayer(confirm, client);

export async function removeProject(id: string) {
  const ok = await dialog.open({
    title: "Delete this project?",
    action: "Delete",
  });
  if (ok) await api.removeProject(id);
}

export function App({ children }: { children: ReactNode }) {
  return (
    <StackProvider client={client}>
      {children}
      <StackOutlet />
    </StackProvider>
  );
}
// #endregion
