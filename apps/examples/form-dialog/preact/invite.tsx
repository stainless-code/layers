import { layerOptions } from "@stainless-code/preact-layers";
import type { LayerComponentProps } from "@stainless-code/preact-layers";

import { Modal } from "./Modal";

interface Invitation {
  email: string;
  role: string;
}

function InviteDialog({
  call,
  payload,
}: LayerComponentProps<{ team: string }, Invitation | undefined>) {
  return (
    <Modal title={`Invite to ${payload.team}`} onClose={() => void call.end()}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const values = new FormData(event.currentTarget);
          void call.end({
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
        <button type="button" onClick={() => void call.end()}>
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
