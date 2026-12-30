import { layerOptions } from "@stainless-code/preact-layers";
import type { LayerComponentProps } from "@stainless-code/preact-layers";

import { CloseOnError } from "./CloseOnError";

interface Person {
  name: string;
}

function PersonCard({ call, payload }: LayerComponentProps<Person, boolean>) {
  return (
    <dialog open aria-label="Person">
      <p>{payload.name.toUpperCase()}</p>
      <button onClick={() => void call.end(true)}>Close</button>
    </dialog>
  );
}

export const person = layerOptions({
  key: ["person"],
  component: (props: LayerComponentProps<Person, boolean>) => (
    <CloseOnError close={() => void props.call.end(false, { force: true })}>
      <PersonCard {...props} />
    </CloseOnError>
  ),
});

/** The same without protection. */
export const unprotected = layerOptions({
  key: ["unprotected"],
  component: PersonCard,
});
