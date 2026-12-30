import { layerOptions, useLayer } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

import { confirm } from "./confirm";

interface Person {
  name: string;
}

function RenameDialog({
  call,
  payload,
}: LayerComponentProps<Person, string | undefined>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const question = useLayer(confirm);
  const [name, setName] = useState(payload.name);
  const hasChanged = name !== payload.name;

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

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
    <dialog
      ref={dialog}
      aria-labelledby={title}
      onCancel={(event) => {
        event.preventDefault();
        void call.end();
      }}
    >
      <h2 id={title}>Change your name</h2>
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
    </dialog>
  );
}

export const rename = layerOptions<Person, string | undefined>({
  key: ["rename"],
  component: RenameDialog,
});
