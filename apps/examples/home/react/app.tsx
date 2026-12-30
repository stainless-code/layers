/** What the two versions of the button share. It isn't on the page. */
import { layerOptions } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";

export interface Project {
  id: string;
  name: string;
}

export const api = {
  removed: [] as string[],
  remove: async (id: string) => {
    api.removed.push(id);
    document.body.dataset.removed = api.removed.join(" ");
  },
};

export function ConfirmDialog(props: {
  open: boolean;
  title: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!props.open) return null;
  return (
    <div role="dialog" aria-label={props.title}>
      <button onClick={props.onCancel}>Cancel</button>
      <button onClick={props.onConfirm}>Confirm</button>
    </div>
  );
}

function ConfirmLayer({
  call,
  payload,
}: LayerComponentProps<{ title: string }, boolean>) {
  return (
    <ConfirmDialog
      open
      title={payload.title}
      onCancel={() => void call.end(false)}
      onConfirm={() => void call.end(true)}
    />
  );
}

export const confirm = layerOptions<{ title: string }, boolean>({
  key: ["confirm"],
  component: ConfirmLayer,
});
