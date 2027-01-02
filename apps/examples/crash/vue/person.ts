import { layerOptions } from "@stainless-code/vue-layers";

import PersonCard from "./PersonCard.vue";
import SafePerson from "./SafePerson.vue";

export const person = layerOptions({ key: ["person"], component: SafePerson });

/** The same without protection. */
export const unprotected = layerOptions({
  key: ["unprotected"],
  component: PersonCard,
});
