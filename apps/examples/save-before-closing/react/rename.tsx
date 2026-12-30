import { layerOptions, useMutationFlow } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";
import { useState } from "react";

import { Modal } from "./Modal";
import { saveName } from "./server";

function RenameDialog({
  call,
  payload,
}: LayerComponentProps<{ name: string }, string | undefined>) {
  const { pending, run } = useMutationFlow(call);
  const [name, setName] = useState(payload.name);
  const [error, setError] = useState("");

  async function save() {
    setError("");
    try {
      await run(() => saveName(name)).orEnd(name);
    } catch {
      setError("That didn’t work. Try again.");
    }
  }

  function close() {
    if (!pending) void call.end();
  }

  return (
    <Modal title="Rename the project" onClose={close}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <label>
          Name{" "}
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button type="button" disabled={pending} onClick={close}>
          Cancel
        </button>
        <button disabled={pending}>{pending ? "Saving…" : "Save"}</button>
      </form>
    </Modal>
  );
}

export const rename = layerOptions<{ name: string }, string | undefined>({
  key: ["rename"],
  component: RenameDialog,
});
