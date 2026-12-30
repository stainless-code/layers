import { Component, input } from "@angular/core";
import { layerOptions } from "@stainless-code/angular-layers";
import type { LayerCallContext } from "@stainless-code/angular-layers";

import { Modal } from "./modal";

type Answer = "save" | "discard" | "stay";

@Component({
  selector: "leave-dialog",
  imports: [Modal],
  template: `
    <app-modal heading="Save your changes?" (closed)="call().end('stay')">
      <button (click)="call().end('stay')">Stay here</button>
      <button (click)="call().end('discard')">Don’t save</button>
      <button (click)="call().end('save')">Save</button>
    </app-modal>
  `,
})
class LeaveDialog {
  readonly call = input.required<LayerCallContext<undefined, Answer>>();
}

export const leave = layerOptions<undefined, Answer>({
  key: ["leave"],
  component: LeaveDialog,
});
