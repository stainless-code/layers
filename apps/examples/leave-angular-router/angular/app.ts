import { Component, inject, signal, ViewContainerRef } from "@angular/core";
import { RouterLink, RouterOutlet } from "@angular/router";
import type { CanDeactivateFn, Routes } from "@angular/router";
import {
  injectLayer,
  provideLayerClient,
  renderStack,
} from "@stainless-code/angular-layers";

import { leave } from "../../unsaved-changes/angular/leave";

const drafts = { saved: "Dear Ada," };

// #region code
@Component({
  selector: "app-letter",
  imports: [RouterLink],
  template: `
    <label>
      Your letter
      <input [value]="text()" (input)="text.set($any($event.target).value)" />
    </label>
    <a routerLink="/inbox">Inbox</a>
  `,
})
export class Letter {
  readonly dialog = injectLayer(leave);
  readonly text = signal(drafts.saved);

  async mayLeave() {
    if (this.text() === drafts.saved) return true;
    const answer = await this.dialog.open(undefined);
    if (answer === "save") drafts.saved = this.text();
    return answer !== "stay";
  }
}

const askFirst: CanDeactivateFn<Letter> = (letter) => letter.mayLeave();

export const routes: Routes = [
  { path: "", component: Letter, canDeactivate: [askFirst] },
  { path: "inbox", loadComponent: () => Inbox },
];
// #endregion

@Component({
  selector: "app-inbox",
  imports: [RouterLink],
  template: `
    <p role="status">In your inbox: {{ saved }}</p>
    <a routerLink="/">Write</a>
  `,
})
class Inbox {
  readonly saved = drafts.saved;
}

@Component({
  selector: "app-root",
  imports: [RouterOutlet],
  providers: [provideLayerClient()],
  template: `<router-outlet />`,
})
export class App {
  constructor() {
    renderStack(inject(ViewContainerRef));
  }
}
