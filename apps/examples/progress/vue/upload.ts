import { layerOptions } from "@stainless-code/vue-layers";

import UploadToast from "./UploadToast.vue";

export const uploadToast = layerOptions({
  stack: "toasts",
  key: ["upload"],
  component: UploadToast,
});
