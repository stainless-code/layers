import {
  defineStackElements,
  provideLayerClient,
  useLayer,
} from "@stainless-code/lit-layers";
import { html, LitElement } from "lit";
import { customElement, state } from "lit/decorators.js";

import { chooseFilter } from "./filter-drawer";
import type { Filter } from "./filter-drawer";

defineStackElements();

@customElement("task-list")
export class TaskList extends LitElement {
  drawer = useLayer(this, chooseFilter);
  @state() filter: Filter = "all";

  async choose() {
    this.filter = await this.drawer.open({ filter: this.filter });
  }

  render() {
    return html`
      <button @click=${this.choose}>Filter</button>
      <p role="status">You see ${this.filter} tasks.</p>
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
      <task-list></task-list>
      <stack-outlet></stack-outlet>
    `;
  }
}
