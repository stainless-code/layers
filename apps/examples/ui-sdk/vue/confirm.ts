import { layerOptions } from "@stainless-code/vue-layers";

import ConfirmDialog from "./ConfirmDialog.vue";

export const confirm = layerOptions({
  key: ["confirm"],
  component: ConfirmDialog,
  enteringDelay: 1,
  exitingDelay: 1000,
});
