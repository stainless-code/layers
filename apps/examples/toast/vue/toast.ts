import { layerOptions } from "@stainless-code/vue-layers";

import Toast from "./Toast.vue";

export const toast = layerOptions({
  stack: "toasts",
  key: ["toast"],
  component: Toast,
});
