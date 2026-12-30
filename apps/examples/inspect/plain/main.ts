import { createLayer, LayerClient } from "@stainless-code/layers";

import { confirm } from "../../confirm-dialog/plain/confirm";
import { drawLayers } from "../../confirm-dialog/plain/outlet";
import { showDevtools } from "./devtools";

const client = new LayerClient();
const dialog = createLayer(confirm, client);
drawLayers(client, document.body);
const button = document.createElement("button");
button.textContent = "Delete";
button.addEventListener(
  "click",
  () => void dialog.open({ title: "Delete it?", action: "Delete" }),
);
document.body.append(button);
if (import.meta.env.DEV) showDevtools(client);
