import { useState } from "react";

import { api, ConfirmDialog } from "./app";
import type { Project } from "./app";

// #region code
export function DeleteButton({ project }: { project: Project }) {
  const [isAsking, setIsAsking] = useState(false);

  return (
    <>
      <button onClick={() => setIsAsking(true)}>Delete</button>
      <ConfirmDialog
        open={isAsking}
        title={`Delete ${project.name}?`}
        onCancel={() => setIsAsking(false)}
        onConfirm={async () => {
          setIsAsking(false);
          await api.remove(project.id);
        }}
      />
    </>
  );
}
// #endregion
