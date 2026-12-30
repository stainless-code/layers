import { Component } from "@angular/core";
import { layerOptions } from "@stainless-code/angular-layers";

import { LayerView } from "./layer-view";

interface Upload {
  file: string;
  percent: number;
}

@Component({
  selector: "upload-toast",
  template: `
    <label class="toast">
      {{ payload.file }}
      <progress max="100" [value]="payload.percent"></progress>
    </label>
  `,
})
class UploadToast extends LayerView<Upload, void> {}

export const uploadToast = layerOptions<Upload>({
  stack: "toasts",
  key: ["upload"],
  component: UploadToast,
});
