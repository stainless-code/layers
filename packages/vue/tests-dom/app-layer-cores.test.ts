import { createStackHook } from "@stainless-code/vue-layers";
import { createApp, h, ref } from "vue";
import type { Component } from "vue";

import { describeAppLayerCores } from "../../core/tests-shared/app-layer-cores";

const settle = () => new Promise<void>((r) => setTimeout(r, 10));

describeAppLayerCores(async ({ client, options, onResolved }) => {
  const { StackProvider, AppLayer } = createStackHook({ stack: "s" });
  const open = ref(false);
  const app = createApp({
    render: () =>
      h(StackProvider as Component, { client }, () =>
        h(AppLayer as unknown as Component, {
          options,
          open: open.value,
          payload: 1,
          onResolved,
        }),
      ),
  });
  app.mount(document.createElement("div"));
  return {
    setOpen: async (value) => {
      open.value = value;
      await settle();
    },
    unmount: async () => {
      app.unmount();
      await settle();
    },
  };
});
