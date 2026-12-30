import { LitElement } from "lit";

import { describeAppLayerCores } from "../../core/tests-shared/app-layer-cores";
import { createStackHook } from "../src/index";
import type { AppLayerProps } from "../src/index";

const settle = () => new Promise<void>((r) => setTimeout(r, 10));
let count = 0;

describeAppLayerCores(async ({ client, options, onResolved }) => {
  const { AppLayer } = createStackHook({ client, stack: "s" });
  class Host extends LitElement {
    layer = new AppLayer(this, {
      options: options as AppLayerProps<unknown, unknown>["options"],
      open: false,
      payload: 1,
      onResolved,
    });
  }
  const tag = `test-lit-cores-${++count}`;
  customElements.define(tag, Host);
  const host = document.createElement(tag) as Host;
  document.body.append(host);
  await settle();
  return {
    setOpen: async (open) => {
      host.layer.open = open;
      await settle();
    },
    unmount: async () => {
      host.remove();
      await settle();
    },
  };
});
