import { layerOptions } from "@stainless-code/vue-layers";

import ConfirmDialog from "./ConfirmDialog.vue";

export interface Question {
  title: string;
  action: string;
}

export const confirm = layerOptions<Question, boolean>({
  key: ["confirm"],
  component: ConfirmDialog,
});
