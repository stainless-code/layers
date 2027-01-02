import { Component, ElementRef, input, viewChild } from "@angular/core";
import type { AfterViewInit, OnDestroy } from "@angular/core";
import { layerOptions } from "@stainless-code/angular-layers";
import type { LayerCallContext } from "@stainless-code/angular-layers";

import { popUp } from "./pop-up";

interface MenuProps {
  button: HTMLButtonElement;
  items: string[];
}

@Component({
  selector: "app-menu",
  styleUrl: "./menu.css",
  template: `
    <div #menu class="menu" popover="auto" role="menu">
      @for (item of payload().items; track item) {
        <button role="menuitem" tabindex="-1" (click)="call().end(item)">
          {{ item }}
        </button>
      }
    </div>
  `,
})
class Menu implements AfterViewInit, OnDestroy {
  readonly call =
    input.required<LayerCallContext<MenuProps, string | undefined>>();
  readonly payload = input.required<MenuProps>();
  readonly menu = viewChild.required<ElementRef<HTMLElement>>("menu");
  hide?: () => void;

  ngAfterViewInit() {
    this.hide = popUp(
      this.menu().nativeElement,
      this.payload().button,
      () => void this.call().end(undefined),
    );
  }

  ngOnDestroy() {
    this.hide?.();
  }
}

export const menu = layerOptions({ key: ["menu"], component: Menu });
