import { html, LitElement } from "lit";
import { customElement, property, query } from "lit/decorators.js";

/** The element with the focus, also when it is inside of another element. */
function focused() {
  let element = document.activeElement;
  while (element?.shadowRoot?.activeElement) {
    element = element.shadowRoot.activeElement;
  }
  return element as HTMLElement | null;
}

/** Sends `closed` when somebody presses Escape. */
@customElement("app-modal")
export class Modal extends LitElement {
  @property() heading = "";
  @query("dialog") dialog!: HTMLDialogElement;
  opener = focused();

  firstUpdated() {
    // A step that is skipped at once is gone before it is drawn.
    if (this.isConnected) this.dialog.showModal();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.opener?.focus();
  }

  cancel(event: Event) {
    // A dialog or a file field inside of this one sends it, too.
    if (event.target !== event.currentTarget) return;
    if (!event.cancelable) return;
    event.preventDefault();
    this.dispatchEvent(new Event("closed"));
  }

  /** The browser can be stopped once. When it closes the dialog anyway, open it again and ask. */
  reopen() {
    if (!this.isConnected || this.dialog.open) return;
    this.dialog.showModal();
    this.dispatchEvent(new Event("closed"));
  }

  render() {
    return html`
      <dialog
        aria-labelledby="heading"
        @cancel=${this.cancel}
        @close=${this.reopen}
      >
        <h2 id="heading">${this.heading}</h2>
        <slot></slot>
      </dialog>
    `;
  }
}
