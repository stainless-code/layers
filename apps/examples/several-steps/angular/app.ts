import { Component, signal } from "@angular/core";
import {
  injectLayer,
  LayerClient,
  provideLayerClient,
} from "@stainless-code/angular-layers";

import { LayerOutlet } from "./layer-outlet";
import { step } from "./step";

const steps = [
  { title: "Welcome", text: "This is where your projects are." },
  { title: "Search", text: "Press / to find one." },
  { title: "Share", text: "Invite somebody with the button on top." },
];

@Component({
  selector: "app-tour",
  template: `
    <button (click)="start()">Start the tour</button>
    <p role="status">{{ status() }}</p>
  `,
})
class Tour {
  readonly dialog = injectLayer(step);
  readonly status = signal("Three steps are waiting.");

  async start() {
    const answers = steps.map((payload) => this.dialog.open(payload));
    let seen = 0;
    for (const answer of answers) {
      if ((await answer) === "next") seen += 1;
      else await this.dialog.stack.dismissAll("skip");
    }
    this.status.set(`You saw ${seen} of ${steps.length} steps.`);
  }
}

@Component({
  selector: "app-root",
  imports: [LayerOutlet, Tour],
  providers: [
    provideLayerClient(
      new LayerClient({
        defaultStackOptions: { tour: { scope: { strategy: "serial" } } },
      }),
    ),
  ],
  template: `
    <app-tour />
    <layer-outlet stack="tour" />
  `,
})
export class App {}
