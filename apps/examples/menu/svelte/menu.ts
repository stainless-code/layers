import { layerOptions } from "@stainless-code/svelte-layers";

export interface MenuProps {
  button: HTMLButtonElement;
  items: string[];
}

export const menu = layerOptions<MenuProps, string | undefined>({
  key: ["menu"],
});
