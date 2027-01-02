import { layerOptions } from "@stainless-code/svelte-layers";

export interface Step {
  title: string;
  text: string;
}
export type Answer = "next" | "skip";

export const step = layerOptions<Step, Answer>({
  stack: "tour",
  key: ["step"],
});
