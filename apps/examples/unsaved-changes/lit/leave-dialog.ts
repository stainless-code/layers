import { layerOptions } from "@stainless-code/lit-layers";
import type { LayerCallContext } from "@stainless-code/lit-layers";
import { html, LitElement } from "lit";
import { customElement, property } from "lit/decorators.js";

import "./modal";

type Answer = "save" | "discard" | "stay";

@customElement("leave-dialog")
class LeaveDialog extends LitElement {
  @property({ attribute: false }) call!: LayerCallContext<undefined, Answer>;

  render() {
    return html`
      <app-modal
        heading="Save your changes?"
        @closed=${() => this.call.end("stay")}
      >
        <button @click=${() => this.call.end("stay")}>Stay here</button>
        <button @click=${() => this.call.end("discard")}>Don’t save</button>
        <button @click=${() => this.call.end("save")}>Save</button>
      </app-modal>
    `;
  }
}

export const leave = layerOptions<undefined, Answer>({
  key: ["leave"],
  component: LeaveDialog,
});
