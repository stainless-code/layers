import {
  defineStackElements,
  provideLayerClient,
  useLayer,
} from "@stainless-code/lit-layers";
import { html, LitElement } from "lit";
import { customElement, state } from "lit/decorators.js";

import { invite } from "./invite-dialog";

defineStackElements();

@customElement("design-team")
export class DesignTeam extends LitElement {
  dialog = useLayer(this, invite);
  @state() status = "Nobody is invited yet.";

  async add() {
    const person = await this.dialog.open({ team: "Design" });
    if (person) this.status = `${person.email} is invited as ${person.role}.`;
  }

  render() {
    return html`
      <button @click=${this.add}>Invite someone</button>
      <p role="status">${this.status}</p>
    `;
  }
}

@customElement("project-app")
export class ProjectApp extends LitElement {
  constructor() {
    super();
    provideLayerClient(this);
  }

  render() {
    return html`
      <design-team></design-team>
      <stack-outlet></stack-outlet>
    `;
  }
}
