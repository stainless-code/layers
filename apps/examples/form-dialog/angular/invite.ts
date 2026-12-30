import { Component, input } from "@angular/core";
import { layerOptions } from "@stainless-code/angular-layers";
import type { LayerCallContext } from "@stainless-code/angular-layers";

import { Modal } from "./modal";

interface Invitation {
  email: string;
  role: string;
}

@Component({
  selector: "invite-dialog",
  imports: [Modal],
  template: `
    <app-modal
      [heading]="'Invite to ' + payload().team"
      (closed)="call().end()"
    >
      <form (submit)="submit($event, email.value, role.value)">
        <label>Email <input #email type="email" required /></label>
        <label>
          Role
          <select #role>
            <option>Reader</option>
            <option>Editor</option>
          </select>
        </label>
        <button type="button" (click)="call().end()">Cancel</button>
        <button>Invite</button>
      </form>
    </app-modal>
  `,
})
class InviteDialog {
  readonly call =
    input.required<
      LayerCallContext<{ team: string }, Invitation | undefined>
    >();
  readonly payload = input.required<{ team: string }>();
  submit(event: Event, email: string, role: string) {
    event.preventDefault();
    void this.call().end({ email, role });
  }
}

export const invite = layerOptions<{ team: string }, Invitation | undefined>({
  key: ["invite"],
  component: InviteDialog,
});
