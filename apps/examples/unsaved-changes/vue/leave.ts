import { layerOptions } from "@stainless-code/vue-layers";

import LeaveDialog from "./LeaveDialog.vue";

export type Answer = "save" | "discard" | "stay";

export const leave = layerOptions<undefined, Answer>({
  key: ["leave"],
  component: LeaveDialog,
});
