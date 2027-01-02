import { Component, signal } from "@angular/core";
import {
  injectLayer,
  provideLayerClient,
} from "@stainless-code/angular-layers";

import { LayerOutlet } from "./layer-outlet";
import { menu } from "./menu";

@Component({
  selector: "app-file",
  template: `
    <button #actions aria-haspopup="menu" (click)="choose(actions)">
      Actions
    </button>
    <p role="status">{{ status() }}</p>
  `,
})
class File {
  readonly menu = injectLayer(menu);
  readonly status = signal("Nothing chosen yet.");

  async choose(button: HTMLButtonElement) {
    const choice = await this.menu.open({
      button,
      items: ["Rename", "Copy", "Delete"],
    });
    this.status.set(choice ? `You chose ${choice}.` : "You closed the menu.");
  }
}

@Component({
  selector: "app-root",
  imports: [File, LayerOutlet],
  providers: [provideLayerClient()],
  template: `<app-file /><layer-outlet />`,
})
export class App {}
