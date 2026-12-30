import { layerOptions } from "@stainless-code/vue-layers";

import UploadToast from "./UploadToast.vue";

export interface Upload {
  file: string;
  percent: number;
}

export const uploadToast = layerOptions<Upload>({
  stack: "toasts",
  key: ["upload"],
  component: UploadToast,
});
