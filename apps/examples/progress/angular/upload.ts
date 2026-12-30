import { Component, input } from "@angular/core";
import { layerOptions } from "@stainless-code/angular-layers";

interface Upload {
  file: string;
  percent: number;
}

@Component({
  selector: "upload-toast",
  template: `
    <label class="toast">
      {{ payload().file }}
      <progress max="100" [value]="payload().percent"></progress>
    </label>
  `,
})
class UploadToast {
  readonly payload = input.required<Upload>();
}

export const uploadToast = layerOptions<Upload>({
  stack: "toasts",
  key: ["upload"],
  component: UploadToast,
});
