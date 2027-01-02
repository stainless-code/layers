import type { LayerClient } from "@stainless-code/layers";
import {
  attachLayerDevtools,
  LayersDevtoolsCore,
} from "@stainless-code/layers-devtools";
import { TanStackDevtoolsCore } from "@tanstack/devtools";

export function showDevtools(client: LayerClient) {
  attachLayerDevtools(client);
  let panel: InstanceType<typeof LayersDevtoolsCore> | undefined;

  const devtools = new TanStackDevtoolsCore({
    plugins: [
      {
        name: "Layers",
        render: (element, props) => {
          panel?.unmount();
          panel = new LayersDevtoolsCore();
          void panel.mount(element, props);
        },
        destroy: () => panel?.unmount(),
      },
    ],
  });
  const place = document.createElement("div");
  document.body.append(place);
  devtools.mount(place);
}
