import { Component, input, signal } from "@angular/core";
import {
  injectLayer,
  layerOptions,
  provideLayerClient,
} from "@stainless-code/angular-layers";
import type { LayerCallContext } from "@stainless-code/angular-layers";

import { LayerOutlet } from "./layer-outlet";

@Component({
  selector: "app-person",
  template: `<dialog open aria-label="Person">
    <p>{{ payload().name.toUpperCase() }}</p>
    <button (click)="call().end(true)">Close</button>
  </dialog>`,
})
class PersonCard {
  readonly call = input.required<LayerCallContext<{ name: string }, boolean>>();
  readonly payload = input.required<{ name: string }>();
}

const person = layerOptions({ key: ["person"], component: PersonCard });

@Component({
  selector: "app-people",
  template: `
    <button (click)="show('Ada')">Ada</button>
    <button (click)="show()">Unprotected</button>
    <p role="status">{{ status() }}</p>
  `,
})
class People {
  readonly person = injectLayer(person);
  readonly status = signal("Nobody asked yet.");

  async show(name?: string) {
    this.status.set("Waiting.");
    const seen = await this.person.open({ name } as { name: string });
    this.status.set(seen ? "You saw it." : "It couldn’t be shown.");
  }
}

@Component({
  selector: "app-root",
  imports: [People, LayerOutlet],
  providers: [provideLayerClient()],
  template: `<app-people /><layer-outlet />`,
})
export class App {}
