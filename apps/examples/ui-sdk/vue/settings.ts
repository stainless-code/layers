import { layerOptions } from "@stainless-code/vue-layers";

import SettingsDrawer from "./SettingsDrawer.vue";

export const settings = layerOptions({
  key: ["settings"],
  component: SettingsDrawer,
  enteringDelay: 1,
  exitingDelay: 1000,
});
