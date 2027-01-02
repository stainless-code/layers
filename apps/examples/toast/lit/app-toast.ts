import { layerOptions } from "@stainless-code/lit-layers";
import type { LayerCallContext } from "@stainless-code/lit-layers";
import { html, LitElement } from "lit";
import { customElement, property } from "lit/decorators.js";

@customElement("app-toast")
class AppToast extends LitElement {
  @property({ attribute: false }) call!: LayerCallContext<
    { text: string },
    boolean
  >;
  @property({ attribute: false }) payload!: { text: string };
  timer?: ReturnType<typeof setTimeout>;

  start() {
    this.timer = setTimeout(() => void this.call.end(false), 5000);
  }

  hold() {
    clearTimeout(this.timer);
  }

  connectedCallback() {
    super.connectedCallback();
    this.start();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.hold();
  }

  render() {
    return html`
      <div
        class="toast"
        @pointerenter=${this.hold}
        @pointerleave=${this.start}
        @focusin=${this.hold}
        @focusout=${this.start}
      >
        ${this.payload.text}
        <button @click=${() => this.call.end(true)}>Undo</button>
      </div>
    `;
  }
}

export const toast = layerOptions({
  stack: "toasts",
  key: ["toast"],
  component: AppToast,
});
