import { Component, input, viewChild, ViewEncapsulation } from "@angular/core";
import type { AfterViewInit, ElementRef, OnDestroy } from "@angular/core";
import { layerOptions } from "@stainless-code/angular-layers";
import type {
  LayerCallContext,
  LayerTransition,
} from "@stainless-code/angular-layers";

export type Filter = "all" | "open" | "done";

@Component({
  selector: "filter-drawer",
  encapsulation: ViewEncapsulation.None,
  template: `
    <dialog
      #drawer
      class="drawer"
      aria-label="Filter"
      [attr.data-transition]="transition()"
      (cancel)="cancel($event)"
    >
      <h2>Filter</h2>
      <button (click)="call().end('all')">All tasks</button>
      <button (click)="call().end('open')">Open tasks</button>
      <button (click)="call().end('done')">Done tasks</button>
    </dialog>
  `,
  styles: `
    .drawer {
      width: min(20rem, 100vw);
      height: 100dvh;
      max-height: none;
      margin: 0 0 0 auto;
      transition: translate 250ms ease;
    }

    .drawer::backdrop {
      transition: opacity 250ms ease;
    }

    .drawer[data-transition="exiting"] {
      translate: 100% 0;
    }

    .drawer[data-transition="exiting"]::backdrop {
      opacity: 0;
    }

    @starting-style {
      .drawer {
        translate: 100% 0;
      }

      .drawer::backdrop {
        opacity: 0;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .drawer,
      .drawer::backdrop {
        transition: none;
      }
    }
  `,
})
class FilterDrawer implements AfterViewInit, OnDestroy {
  readonly call =
    input.required<LayerCallContext<{ filter: Filter }, Filter>>();
  readonly payload = input.required<{ filter: Filter }>();
  readonly transition = input<LayerTransition>();
  opener: HTMLElement | null = null;
  readonly drawer = viewChild.required<ElementRef<HTMLDialogElement>>("drawer");

  ngAfterViewInit() {
    this.opener = document.activeElement as HTMLElement | null;
    this.drawer().nativeElement.showModal();
  }

  ngOnDestroy() {
    this.opener?.focus();
  }

  cancel(event: Event) {
    event.preventDefault();
    void this.call().end(this.payload().filter);
  }
}

export const chooseFilter = layerOptions({
  key: ["filter"],
  component: FilterDrawer,
  exitingDelay: 250,
});
