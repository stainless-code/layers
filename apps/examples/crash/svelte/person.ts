import { layerOptions } from "@stainless-code/svelte-layers";

export const person = layerOptions<{ name: string }, boolean>({
  key: ["person"],
});

/** The same without protection. */
export const unprotected = layerOptions<{ name: string }, boolean>({
  key: ["unprotected"],
});
