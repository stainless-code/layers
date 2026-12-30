import { layerOptions } from "@stainless-code/vue-layers";

import InviteDialog from "./InviteDialog.vue";

export interface Invitation {
  email: string;
  role: string;
}

export const invite = layerOptions<{ team: string }, Invitation | undefined>({
  key: ["invite"],
  component: InviteDialog,
});
