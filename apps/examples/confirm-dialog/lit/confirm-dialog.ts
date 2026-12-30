import { layerOptions } from "@stainless-code/lit-layers";
import type { LayerCallContext } from "@stainless-code/lit-layers";
import { html, LitElement } from "lit";
import { customElement, property, query } from "lit/decorators.js";

interface Question {
  title: string;
  action: string;
}

/** The element with the focus, also when it is inside of another element. */
function focused() {
  let element = document.activeElement;
  while (element?.shadowRoot?.activeElement) {
    element = element.shadowRoot.activeElement;
  }
  return element as HTMLElement | null;
}

@customElement("confirm-dialog")
class ConfirmDialog extends LitElement {
  @property({ attribute: false }) call!: LayerCallContext<Question, boolean>;
  @property({ attribute: false }) payload!: Question;
  @query("dialog") dialog!: HTMLDialogElement;
  opener = focused();

  firstUpdated() {
    this.dialog.showModal();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.opener?.focus();
  }

  cancel(event: Event) {
    event.preventDefault();
    void this.call.end(false);
  }

  render() {
    return html`
      <dialog aria-labelledby="title" @cancel=${this.cancel}>
        <h2 id="title">${this.payload.title}</h2>
        <button @click=${() => this.call.end(false)}>Keep it</button>
        <button @click=${() => this.call.end(true)}>
          ${this.payload.action}
        </button>
      </dialog>
    `;
  }
}

export const confirm = layerOptions<Question, boolean>({
  key: ["confirm"],
  component: ConfirmDialog,
});
