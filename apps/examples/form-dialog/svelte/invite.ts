import { layerOptions } from "@stainless-code/svelte-layers";

export interface Team {
  team: string;
}

export interface Invitation {
  email: string;
  role: string;
}

export const invite = layerOptions<Team, Invitation | undefined>({
  key: ["invite"],
});
