import {
  defineStackElements,
  provideLayerClient,
  useLayer,
} from "@stainless-code/lit-layers";
import { html, LitElement } from "lit";
import { customElement, state } from "lit/decorators.js";

import { confirm } from "./confirm-dialog";

defineStackElements();

@customElement("delete-project")
export class DeleteProject extends LitElement {
  dialog = useLayer(this, confirm);
  @state() status = "The project is here.";

  async remove() {
    const ok = await this.dialog.open({
      title: "Delete this project?",
      action: "Delete",
    });
    this.status = ok ? "The project is deleted." : "You kept the project.";
  }

  render() {
    return html`
      <button @click=${this.remove}>Delete project</button>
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
      <delete-project></delete-project>
      <stack-outlet></stack-outlet>
    `;
  }
}
