import { Component, signal } from "@angular/core";
import {
  injectLayer,
  provideLayerClient,
} from "@stainless-code/angular-layers";

import { LayerOutlet } from "./layer-outlet";
import { uploadToast } from "./upload";

/** Stands for your upload, and tells how far it is. */
async function send(onProgress: (percent: number) => void) {
  for (let percent = 10; percent <= 100; percent += 10) {
    await new Promise((resolve) => setTimeout(resolve, 200));
    onProgress(percent);
  }
}

@Component({
  selector: "app-files",
  template: `
    <button (click)="upload()">Upload a photo</button>
    <p role="status">{{ status() }}</p>
  `,
})
class Files {
  readonly toast = injectLayer(uploadToast);
  readonly status = signal("No photo yet.");

  async upload() {
    void this.toast.upsert({ file: "photo.jpg", percent: 0 });
    await send((percent) => this.toast.update({ percent }));
    void this.toast.dismiss();
    this.status.set("The photo is there.");
  }
}

@Component({
  selector: "app-root",
  imports: [Files, LayerOutlet],
  providers: [provideLayerClient()],
  template: `
    <app-files />
    <div class="toasts" aria-live="polite"><layer-outlet stack="toasts" /></div>
  `,
})
export class App {}
