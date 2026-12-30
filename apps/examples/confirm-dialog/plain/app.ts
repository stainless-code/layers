import { createLayer, LayerClient } from "@stainless-code/layers";

import { confirm } from "./confirm";
import { drawLayers } from "./outlet";

const client = new LayerClient();
const dialog = createLayer(confirm, client);
drawLayers(client, document.body);

const button = document.createElement("button");
button.textContent = "Delete project";
const status = document.createElement("p");
status.role = "status";
status.textContent = "The project is here.";
document.body.append(button, status);

button.addEventListener("click", async () => {
  const ok = await dialog.open({
    title: "Delete this project?",
    action: "Delete",
  });
  status.textContent = ok ? "The project is deleted." : "You kept the project.";
});
