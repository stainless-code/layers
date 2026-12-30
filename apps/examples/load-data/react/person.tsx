import { layerOptions, useLayer } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";

import { Modal } from "./Modal";
import { fetchPerson } from "./server";
import type { Person } from "./server";

function PersonDialog({
  call,
  payload,
  phase,
  data,
}: LayerComponentProps<{ id: string }, void, Error, Person>) {
  const person = useLayer(personLayer);

  return (
    <Modal title="Person" onClose={() => void call.end()}>
      {phase === "pending" && <p>Loading…</p>}
      {phase === "error" && (
        <>
          <p role="alert">The server doesn’t answer.</p>
          <button onClick={() => person.upsert(payload).catch(() => {})}>
            Try again
          </button>
        </>
      )}
      {data && <p>{`${data.name} works in ${data.team}.`}</p>}
      <button onClick={() => void call.end()}>Close</button>
    </Modal>
  );
}

export const personLayer = layerOptions<{ id: string }, void, Error, Person>({
  key: ["person"],
  component: PersonDialog,
  loadFn: ({ payload, signal }) => fetchPerson(payload.id, signal),
});
