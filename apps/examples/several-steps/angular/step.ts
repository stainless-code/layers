import { Component } from "@angular/core";
import { layerOptions } from "@stainless-code/angular-layers";

import { LayerView } from "./layer-view";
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
    <app-modal [heading]="payload.title" (closed)="call.end('skip')">
      <p>{{ payload.text }}</p>
      <button (click)="call.end('skip')">Skip the rest</button>
      <button (click)="call.end('next')">Next</button>
    </app-modal>
  `,
})
class StepDialog extends LayerView<Step, Answer> {}

export const step = layerOptions<Step, Answer>({
  stack: "tour",
  key: ["step"],
  component: StepDialog,
});
