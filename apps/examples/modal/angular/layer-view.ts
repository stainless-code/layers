import { Directive, Input } from "@angular/core";
import type { LayerComponentProps } from "@stainless-code/angular-layers";

/** Everything that Layers gives a component. Extend it for each dialog. */
@Directive()
export abstract class LayerView<P, R> {
  @Input({ required: true }) call!: LayerComponentProps<P, R>["call"];
  @Input({ required: true }) payload!: P;
  @Input() data?: LayerComponentProps<P, R>["data"];
  @Input() error?: LayerComponentProps<P, R>["error"];
  @Input() phase?: LayerComponentProps<P, R>["phase"];
  @Input() transition?: LayerComponentProps<P, R>["transition"];
  @Input() dismissing = false;
  @Input() actionStatus?: LayerComponentProps<P, R>["actionStatus"];
}
