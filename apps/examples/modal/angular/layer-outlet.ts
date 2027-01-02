import {
  Component,
  HostAttributeToken,
  inject,
  ViewContainerRef,
} from "@angular/core";
import { renderStack } from "@stainless-code/angular-layers";

/** Draws the layers of a stack where it stands: `<layer-outlet stack="toasts" />`. */
@Component({ selector: "layer-outlet", template: "" })
export class LayerOutlet {
  constructor() {
    const stack = inject(new HostAttributeToken("stack"), { optional: true });
    renderStack(inject(ViewContainerRef), stack ?? "default");
  }
}
