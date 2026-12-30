import {
  defineStackElements,
  provideLayerClient,
  useLayer,
} from "@stainless-code/lit-layers";
import { html, LitElement } from "lit";
import { customElement, state } from "lit/decorators.js";

import { menu } from "./app-menu";

defineStackElements();

@customElement("project-file")
export class ProjectFile extends LitElement {
  menu = useLayer(this, menu);
  @state() status = "Nothing chosen yet.";

  async choose(event: MouseEvent) {
    const choice = await this.menu.open({
      button: event.currentTarget as HTMLButtonElement,
      items: ["Rename", "Copy", "Delete"],
    });
    this.status = choice ? `You chose ${choice}.` : "You closed the menu.";
  }

  render() {
    return html`
      <button aria-haspopup="menu" @click=${this.choose}>Actions</button>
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
    return html`<project-file></project-file><stack-outlet></stack-outlet>`;
  }
}
