import { layerOptions } from "@stainless-code/svelte-layers";

export type Answer = "save" | "discard" | "stay";

export const leave = layerOptions<undefined, Answer>({
  key: ["leave"],
});
