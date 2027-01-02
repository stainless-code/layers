import { createLayer, LayerClient } from "@stainless-code/react-layers";

import { confirm } from "./confirm";

export const client = new LayerClient();
export const askFirst = createLayer(confirm, client);
