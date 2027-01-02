import { Component, signal } from "@angular/core";
import {
  injectLayer,
  provideLayerClient,
} from "@stainless-code/angular-layers";

import { LayerOutlet } from "./layer-outlet";
import { settings } from "./settings";

@Component({
  selector: "app-root",
  imports: [LayerOutlet],
  providers: [provideLayerClient()],
  template: `
    <button (click)="open()">Settings</button>
    <p role="status">{{ status() }}</p>
    <layer-outlet />
  `,
})
export class App {
  readonly dialog = injectLayer(settings);
  readonly status = signal("The project is here.");

  async open() {
    const answer = await this.dialog.open({ project: "Website" });
    if (answer === "deleted") this.status.set("The project is deleted.");
  }
}
