import { Component, input, output, viewChild } from "@angular/core";
import type { AfterViewInit, ElementRef, OnDestroy } from "@angular/core";

@Component({
  selector: "app-modal",
  template: `
    <dialog
      #dialog
      [attr.aria-label]="heading()"
      (cancel)="cancel($event)"
      (close)="reopen()"
    >
      <h2>{{ heading() }}</h2>
      <ng-content />
    </dialog>
  `,
})
export class Modal implements AfterViewInit, OnDestroy {
  readonly heading = input.required<string>();
  readonly closed = output<void>();
  readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>("dialog");
  opener: HTMLElement | null = null;

  ngAfterViewInit() {
    this.opener = document.activeElement as HTMLElement | null;
    this.dialog().nativeElement.showModal();
  }

  ngOnDestroy() {
    this.opener?.focus();
  }

  cancel(event: Event) {
    // A dialog or a file field inside of this one sends it, too.
    if (event.target !== event.currentTarget) return;
    if (!event.cancelable) return;
    event.preventDefault();
    this.closed.emit();
  }

  /** The browser stops only once. Then open it again, and ask. */
  reopen() {
    const dialog = this.dialog().nativeElement;
    if (!dialog.isConnected || dialog.open) return;
    dialog.showModal();
    this.closed.emit();
  }
}
