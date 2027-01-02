import { Component, input, viewChild } from "@angular/core";
import type { AfterViewInit, ElementRef, OnDestroy } from "@angular/core";
import { layerOptions } from "@stainless-code/angular-layers";
import type { LayerCallContext } from "@stainless-code/angular-layers";

interface Question {
  title: string;
  action: string;
}

@Component({
  selector: "confirm-dialog",
  template: `
    <dialog
      #dialog
      [attr.aria-label]="payload().title"
      (cancel)="cancel($event)"
    >
      <h2>{{ payload().title }}</h2>
      <button (click)="call().end(false)">Keep it</button>
      <button (click)="call().end(true)">{{ payload().action }}</button>
    </dialog>
  `,
})
class ConfirmDialog implements AfterViewInit, OnDestroy {
  readonly call = input.required<LayerCallContext<Question, boolean>>();
  readonly payload = input.required<Question>();
  opener: HTMLElement | null = null;
  readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>("dialog");

  ngAfterViewInit() {
    this.opener = document.activeElement as HTMLElement | null;
    this.dialog().nativeElement.showModal();
  }

  ngOnDestroy() {
    this.opener?.focus();
  }

  cancel(event: Event) {
    event.preventDefault();
    void this.call().end(false);
  }
}

export const confirm = layerOptions({
  key: ["confirm"],
  component: ConfirmDialog,
});
