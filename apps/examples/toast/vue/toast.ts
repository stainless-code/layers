import { layerOptions } from "@stainless-code/vue-layers";

import Toast from "./Toast.vue";

export const toast = layerOptions<{ text: string }, boolean>({
  stack: "toasts",
  key: ["toast"],
  component: Toast,
});
