import { layerOptions } from "@stainless-code/svelte-layers";

export interface Upload {
  file: string;
  percent: number;
}

export const uploadToast = layerOptions<Upload>({
  stack: "toasts",
  key: ["upload"],
});
