import { layerOptions, useLayer } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";
import { useEffect, useState } from "react";

import { confirm } from "./confirm";
import { Modal } from "./Modal";

interface Person {
  name: string;
}

function RenameDialog({
  call,
  payload,
}: LayerComponentProps<Person, string | undefined>) {
  const question = useLayer(confirm);
  const [name, setName] = useState(payload.name);
  const hasChanged = name !== payload.name;

  useEffect(() => {
    if (!hasChanged) return;
    return call.addBlocker(() =>
      question.open({
        title: "Throw away the new name?",
        action: "Throw away",
      }),
    );
  }, [call, hasChanged, question]);

  return (
    <Modal title="Change your name" onClose={() => void call.end()}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void call.end(name, { force: true });
        }}
      >
        <label>
          Name{" "}
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <button type="button" onClick={() => void call.end()}>
          Close
        </button>
        <button type="submit">Save</button>
      </form>
    </Modal>
  );
}

export const rename = layerOptions<Person, string | undefined>({
  key: ["rename"],
  component: RenameDialog,
});
