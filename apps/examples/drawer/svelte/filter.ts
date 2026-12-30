import { layerOptions } from "@stainless-code/svelte-layers";

export type Filter = "all" | "open" | "done";

export interface Chosen {
  filter: Filter;
}

export const chooseFilter = layerOptions<Chosen, Filter>({
  key: ["filter"],
  exitingDelay: 250,
});
