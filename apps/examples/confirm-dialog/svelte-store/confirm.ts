import { layerOptions } from "@stainless-code/svelte-layers/store";

export interface Question {
  title: string;
  action: string;
}

export const confirm = layerOptions<Question, boolean>({
  key: ["confirm"],
});
