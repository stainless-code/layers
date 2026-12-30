import { layerOptions } from "@stainless-code/vue-layers";

import FilterDrawer from "./FilterDrawer.vue";

export type Filter = "all" | "open" | "done";

export const chooseFilter = layerOptions<{ filter: Filter }, Filter>({
  key: ["filter"],
  component: FilterDrawer,
  exitingDelay: 250,
});
