import { layerOptions } from "@stainless-code/solid-layers";
import type { LayerComponentProps } from "@stainless-code/solid-layers";

import { Modal } from "./Modal";

interface Invitation {
  email: string;
  role: string;
}

function InviteDialog(
  props: LayerComponentProps<{ team: string }, Invitation | undefined>,
) {
  return (
    <Modal
      title={`Invite to ${props.payload.team}`}
      onClose={() => void props.call.end()}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const values = new FormData(event.currentTarget);
          void props.call.end({
            email: String(values.get("email")),
            role: String(values.get("role")),
          });
        }}
      >
        <label>
          Email <input name="email" type="email" required />
        </label>
        <label>
          Role{" "}
          <select name="role">
            <option>Reader</option>
            <option>Editor</option>
          </select>
        </label>
        <button type="button" onClick={() => void props.call.end()}>
          Cancel
        </button>
        <button>Invite</button>
      </form>
    </Modal>
  );
}

export const invite = layerOptions<{ team: string }, Invitation | undefined>({
  key: ["invite"],
  component: InviteDialog,
});
