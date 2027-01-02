import { layerOptions } from "@stainless-code/vue-layers";

import StepDialog from "./StepDialog.vue";

export const step = layerOptions({
  stack: "tour",
  key: ["step"],
  component: StepDialog,
});
