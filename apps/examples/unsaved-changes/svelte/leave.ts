import { layerOptions } from "@stainless-code/svelte-layers";

export type Answer = "save" | "discard" | "stay";

export const leave = layerOptions<void, Answer>({
  key: ["leave"],
});
