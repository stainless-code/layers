import { Component, inject, signal, ViewContainerRef } from "@angular/core";
import {
  injectLayer,
  provideLayerClient,
  renderStack,
} from "@stainless-code/angular-layers";

import { leave } from "./leave";

@Component({
  selector: "app-root",
  providers: [provideLayerClient()],
  template: `
    @if (isWriting()) {
      <label>
        Your letter
        <input #field [value]="text()" (input)="text.set(field.value)" />
      </label>
      <button (click)="goToInbox()">Inbox</button>
    } @else {
      <p role="status">In your inbox: {{ saved() }}</p>
      <button (click)="isWriting.set(true)">Write</button>
    }
  `,
})
export class App {
  readonly dialog = injectLayer(leave);
  readonly saved = signal("Dear Ada,");
  readonly text = signal("Dear Ada,");
  readonly isWriting = signal(true);

  constructor() {
    renderStack(inject(ViewContainerRef));
  }

  async goToInbox() {
    if (this.text() !== this.saved()) {
      const answer = await this.dialog.open(undefined);
      if (answer === "stay") return;
      if (answer === "save") this.saved.set(this.text());
      else this.text.set(this.saved());
    }
    this.isWriting.set(false);
  }
}
