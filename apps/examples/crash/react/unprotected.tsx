import { layerOptions } from "@stainless-code/react-layers";

import { PersonCard } from "./person";

export const unprotected = layerOptions({
  key: ["unprotected"],
  component: PersonCard,
});
