import {
  defineStackElements,
  provideLayerClient,
  useLayer,
} from "@stainless-code/lit-layers";
import { html, LitElement } from "lit";
import { customElement, state } from "lit/decorators.js";

import { uploadToast } from "./upload-toast";

defineStackElements();

/** Stands for your upload, and tells how far it is. */
async function send(onProgress: (percent: number) => void) {
  for (let percent = 10; percent <= 100; percent += 10) {
    await new Promise((resolve) => setTimeout(resolve, 200));
    onProgress(percent);
  }
}

@customElement("photo-upload")
export class PhotoUpload extends LitElement {
  toast = useLayer(this, uploadToast);
  @state() status = "No photo yet.";

  async upload() {
    void this.toast.upsert({ file: "photo.jpg", percent: 0 });
    await send((percent) => this.toast.update({ percent }));
    void this.toast.dismiss();
    this.status = "The photo is there.";
  }

  render() {
    return html`
      <button @click=${this.upload}>Upload a photo</button>
      <p role="status">${this.status}</p>
    `;
  }
}

@customElement("project-app")
export class ProjectApp extends LitElement {
  constructor() {
    super();
    provideLayerClient(this);
  }

  render() {
    return html`
      <photo-upload></photo-upload>
      <div class="toasts" aria-live="polite">
        <stack-outlet stack="toasts"></stack-outlet>
      </div>
    `;
  }
}
