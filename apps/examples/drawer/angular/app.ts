import { Component, inject, signal, ViewContainerRef } from "@angular/core";
import {
  injectLayer,
  provideLayerClient,
  renderStack,
} from "@stainless-code/angular-layers";

import { chooseFilter } from "./filter";
import type { Filter } from "./filter";

@Component({
  selector: "app-root",
  providers: [provideLayerClient()],
  template: `
    <button (click)="choose()">Filter</button>
    <p role="status">You see {{ filter() }} tasks.</p>
  `,
})
export class App {
  readonly drawer = injectLayer(chooseFilter);
  readonly filter = signal<Filter>("all");

  constructor() {
    renderStack(inject(ViewContainerRef));
  }

  async choose() {
    this.filter.set(await this.drawer.open({ filter: this.filter() }));
  }
}
