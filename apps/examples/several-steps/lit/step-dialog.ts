import { layerOptions } from "@stainless-code/lit-layers";
import type { LayerCallContext } from "@stainless-code/lit-layers";
import { html, LitElement } from "lit";
import { customElement, property } from "lit/decorators.js";

import "./modal";

interface Step {
  title: string;
  text: string;
}
type Answer = "next" | "skip";

@customElement("step-dialog")
class StepDialog extends LitElement {
  @property({ attribute: false }) call!: LayerCallContext<Step, Answer>;
  @property({ attribute: false }) payload!: Step;

  render() {
    return html`
      <app-modal
        heading=${this.payload.title}
        @closed=${() => this.call.end("skip")}
      >
        <p>${this.payload.text}</p>
        <button @click=${() => this.call.end("skip")}>Skip the rest</button>
        <button @click=${() => this.call.end("next")}>Next</button>
      </app-modal>
    `;
  }
}

export const step = layerOptions<Step, Answer>({
  stack: "tour",
  key: ["step"],
  component: StepDialog,
});
