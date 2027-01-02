import { Component, inject, signal, ViewContainerRef } from "@angular/core";
import {
  injectLayer,
  provideLayerClient,
  renderStack,
} from "@stainless-code/angular-layers";

import { invite } from "./invite";

@Component({
  selector: "app-root",
  providers: [provideLayerClient()],
  template: `
    <button (click)="add()">Invite someone</button>
    <p role="status">{{ status() }}</p>
  `,
})
export class App {
  readonly dialog = injectLayer(invite);
  readonly status = signal("Nobody is invited yet.");

  constructor() {
    renderStack(inject(ViewContainerRef));
  }

  async add() {
    const person = await this.dialog.open({ team: "Design" });
    if (person) {
      this.status.set(`${person.email} is invited as ${person.role}.`);
    }
  }
}
