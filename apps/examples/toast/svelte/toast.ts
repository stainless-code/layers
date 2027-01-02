import { layerOptions } from "@stainless-code/svelte-layers";

export interface Message {
  text: string;
}

export const toast = layerOptions<Message, boolean>({
  stack: "toasts",
  key: ["toast"],
});
