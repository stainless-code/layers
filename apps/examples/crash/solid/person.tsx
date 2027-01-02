import { layerOptions } from "@stainless-code/solid-layers";
import type { LayerComponentProps } from "@stainless-code/solid-layers";
import { ErrorBoundary, onMount } from "solid-js";

interface Person {
  name: string;
}

function PersonCard(props: LayerComponentProps<Person, boolean>) {
  return (
    <dialog open aria-label="Person">
      <p>{props.payload.name.toUpperCase()}</p>
      <button onClick={() => void props.call.end(true)}>Close</button>
    </dialog>
  );
}

/** Draws nothing, and closes the dialog. */
function Close(props: { close: () => void }) {
  onMount(() => props.close());
  return null;
}

export const person = layerOptions({
  key: ["person"],
  component: (props: LayerComponentProps<Person, boolean>) => (
    <ErrorBoundary
      fallback={
        <Close close={() => void props.call.end(false, { force: true })} />
      }
    >
      <PersonCard {...props} />
    </ErrorBoundary>
  ),
});

/** The same without protection. */
export const unprotected = layerOptions({
  key: ["unprotected"],
  component: PersonCard,
});
