import { Component, input } from "@angular/core";
import { layerOptions } from "@stainless-code/angular-layers";
import type { LayerCallContext } from "@stainless-code/angular-layers";

import { Modal } from "./modal";

interface Step {
  title: string;
  text: string;
}
type Answer = "next" | "skip";

@Component({
  selector: "step-dialog",
  imports: [Modal],
  template: `
    <app-modal [heading]="payload().title" (closed)="call().end('skip')">
      <p>{{ payload().text }}</p>
      <button (click)="call().end('skip')">Skip the rest</button>
      <button (click)="call().end('next')">Next</button>
    </app-modal>
  `,
})
class StepDialog {
  readonly call = input.required<LayerCallContext<Step, Answer>>();
  readonly payload = input.required<Step>();
}

export const step = layerOptions<Step, Answer>({
  stack: "tour",
  key: ["step"],
  component: StepDialog,
});
