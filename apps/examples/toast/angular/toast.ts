import { Component, effect, signal } from "@angular/core";
import { layerOptions } from "@stainless-code/angular-layers";

import { LayerView } from "./layer-view";

@Component({
  selector: "app-toast",
  template: `
    <div
      class="toast"
      (pointerenter)="isHeld.set(true)"
      (pointerleave)="isHeld.set(false)"
    >
      {{ payload.text }}
      <button (click)="call.end(true)">Undo</button>
    </div>
  `,
})
class Toast extends LayerView<{ text: string }, boolean> {
  readonly isHeld = signal(false);

  constructor() {
    super();
    effect((onCleanup) => {
      if (this.isHeld()) return;
      const timer = setTimeout(() => void this.call.end(false), 5000);
      onCleanup(() => clearTimeout(timer));
    });
  }
}

export const toast = layerOptions<{ text: string }, boolean>({
  stack: "toasts",
  key: ["toast"],
  component: Toast,
});
