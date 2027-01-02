import { Component, effect, input, signal } from "@angular/core";
import { layerOptions } from "@stainless-code/angular-layers";
import type { LayerCallContext } from "@stainless-code/angular-layers";

@Component({
  selector: "app-toast",
  template: `
    <div
      class="toast"
      (pointerenter)="isHeld.set(true)"
      (pointerleave)="isHeld.set(false)"
      (focusin)="isHeld.set(true)"
      (focusout)="isHeld.set(false)"
    >
      {{ payload().text }}
      <button (click)="call().end(true)">Undo</button>
    </div>
  `,
})
class Toast {
  readonly call = input.required<LayerCallContext<{ text: string }, boolean>>();
  readonly payload = input.required<{ text: string }>();
  readonly isHeld = signal(false);

  constructor() {
    effect((onCleanup) => {
      if (this.isHeld()) return;
      const timer = setTimeout(() => void this.call().end(false), 5000);
      onCleanup(() => clearTimeout(timer));
    });
  }
}

export const toast = layerOptions({
  stack: "toasts",
  key: ["toast"],
  component: Toast,
});
