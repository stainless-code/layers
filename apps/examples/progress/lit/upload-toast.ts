import { layerOptions } from "@stainless-code/lit-layers";
import { html, LitElement } from "lit";
import { customElement, property } from "lit/decorators.js";

interface Upload {
  file: string;
  percent: number;
}

@customElement("upload-toast")
class UploadToast extends LitElement {
  @property({ attribute: false }) payload!: Upload;

  render() {
    return html`
      <label class="toast">
        ${this.payload.file}
        <progress max="100" .value=${this.payload.percent}></progress>
      </label>
    `;
  }
}

export const uploadToast = layerOptions<Upload>({
  stack: "toasts",
  key: ["upload"],
  component: UploadToast,
});
