import {
  Component,
  inject,
  Injector,
  input,
  runInInjectionContext,
  viewChild,
  ViewContainerRef,
} from "@angular/core";
import type { AfterViewInit, OnInit } from "@angular/core";
import { layerOptions, useLayerGroup } from "@stainless-code/angular-layers";
import type {
  LayerCallContext,
  LayerGroup,
} from "@stainless-code/angular-layers";

import { confirm } from "./confirm";
import { Modal } from "./modal";

type Answer = "deleted" | undefined;

@Component({
  selector: "settings-dialog",
  imports: [Modal],
  template: `
    <app-modal heading="Settings" (closed)="call().end()">
      <button (click)="remove()">Delete project</button>
      <button (click)="call().end()">Close</button>
      <ng-container #place />
    </app-modal>
  `,
})
class SettingsDialog implements OnInit, AfterViewInit {
  readonly call =
    input.required<LayerCallContext<{ project: string }, Answer>>();
  readonly payload = input.required<{ project: string }>();
  readonly injector = inject(Injector);
  readonly place = viewChild.required("place", { read: ViewContainerRef });
  inside!: LayerGroup;

  ngOnInit() {
    runInInjectionContext(this.injector, () => {
      this.inside = useLayerGroup(this.call());
    });
  }

  ngAfterViewInit() {
    runInInjectionContext(this.injector, () => {
      this.inside.renderInto(this.place());
    });
  }

  async remove() {
    const ok = await this.inside.open({
      ...confirm,
      payload: { title: `Delete ${this.payload().project}?`, action: "Delete" },
    });
    if (ok) void this.call().end("deleted");
  }
}

export const settings = layerOptions<{ project: string }, Answer>({
  key: ["settings"],
  component: SettingsDialog,
});
