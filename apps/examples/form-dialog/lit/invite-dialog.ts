import { layerOptions } from "@stainless-code/lit-layers";
import type { LayerCallContext } from "@stainless-code/lit-layers";
import { html, LitElement } from "lit";
import { customElement, property } from "lit/decorators.js";

import "./modal";

interface Team {
  team: string;
}

interface Invitation {
  email: string;
  role: string;
}

@customElement("invite-dialog")
class InviteDialog extends LitElement {
  @property({ attribute: false }) call!: LayerCallContext<
    Team,
    Invitation | undefined
  >;
  @property({ attribute: false }) payload!: Team;

  submit(event: SubmitEvent) {
    event.preventDefault();
    const values = new FormData(event.currentTarget as HTMLFormElement);
    void this.call.end({
      email: String(values.get("email")),
      role: String(values.get("role")),
    });
  }

  render() {
    return html`
      <app-modal
        heading="Invite to ${this.payload.team}"
        @closed=${() => this.call.end()}
      >
        <form @submit=${this.submit}>
          <label>Email <input name="email" type="email" required /></label>
          <label>
            Role
            <select name="role">
              <option>Reader</option>
              <option>Editor</option>
            </select>
          </label>
          <button type="button" @click=${() => this.call.end()}>Cancel</button>
          <button>Invite</button>
        </form>
      </app-modal>
    `;
  }
}

export const invite = layerOptions<Team, Invitation | undefined>({
  key: ["invite"],
  component: InviteDialog,
});
