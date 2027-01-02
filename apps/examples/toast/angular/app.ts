import { Component, signal } from "@angular/core";
import {
  injectLayer,
  provideLayerClient,
} from "@stainless-code/angular-layers";

import { LayerOutlet } from "./layer-outlet";
import { toast } from "./toast";

@Component({
  selector: "app-inbox",
  template: `
    <button [disabled]="letters() === 0" (click)="archive()">
      Archive a letter
    </button>
    <p role="status">Letters in your inbox: {{ letters() }}.</p>
  `,
})
class Inbox {
  readonly toast = injectLayer(toast);
  readonly letters = signal(3);

  async archive() {
    this.letters.update((count) => count - 1);
    const undo = await this.toast.open({ text: "Letter archived" });
    if (undo) this.letters.update((count) => count + 1);
  }
}

@Component({
  selector: "app-root",
  imports: [Inbox, LayerOutlet],
  providers: [provideLayerClient()],
  template: `
    <app-inbox />
    <div class="toasts" aria-live="polite"><layer-outlet stack="toasts" /></div>
  `,
})
export class App {}
