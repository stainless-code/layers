import { Component, inject, signal, ViewContainerRef } from "@angular/core";
import {
  injectLayer,
  provideLayerClient,
  renderStack,
} from "@stainless-code/angular-layers";

import { confirm } from "./confirm";

@Component({
  selector: "app-root",
  providers: [provideLayerClient()],
  template: `
    <button (click)="remove()">Delete project</button>
    <p role="status">{{ status() }}</p>
  `,
})
export class App {
  readonly dialog = injectLayer(confirm);
  readonly status = signal("The project is here.");

  constructor() {
    renderStack(inject(ViewContainerRef));
  }

  async remove() {
    const ok = await this.dialog.open({
      title: "Delete this project?",
      action: "Delete",
    });
    this.status.set(ok ? "The project is deleted." : "You kept the project.");
  }
}
