import { layerOptions } from "@stainless-code/vue-layers";

import StepDialog from "./StepDialog.vue";

export interface Step {
  title: string;
  text: string;
}
export type Answer = "next" | "skip";

export const step = layerOptions<Step, Answer>({
  stack: "tour",
  key: ["step"],
  component: StepDialog,
});
