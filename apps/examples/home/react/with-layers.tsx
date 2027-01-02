import { useLayer } from "@stainless-code/react-layers";

import { api, confirm } from "./app";
import type { Project } from "./app";

// #region code
export function DeleteButton({ project }: { project: Project }) {
  const dialog = useLayer(confirm);

  async function remove() {
    const ok = await dialog.open({
      title: `Delete ${project.name}?`,
    });
    if (ok) await api.remove(project.id);
  }

  return <button onClick={remove}>Delete</button>;
}
// #endregion
