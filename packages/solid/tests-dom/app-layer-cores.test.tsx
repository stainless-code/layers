import { createStackHook } from "@stainless-code/solid-layers";
import { createSignal } from "solid-js";
import { render } from "solid-js/web";

import { describeAppLayerCores } from "../../core/tests-shared/app-layer-cores";

const settle = () => new Promise<void>((r) => setTimeout(r, 10));

describeAppLayerCores(async ({ client, options, onResolved }) => {
  const { StackProvider, AppLayer } = createStackHook({ stack: "s" });
  const [open, setOpen] = createSignal(false);
  const dispose = render(
    () => (
      <StackProvider client={client}>
        <AppLayer
          options={options}
          open={open()}
          payload={1}
          onResolved={onResolved}
        />
      </StackProvider>
    ),
    document.body,
  );
  return {
    setOpen: async (value) => {
      setOpen(value);
      await settle();
    },
    unmount: async () => {
      dispose();
      await settle();
    },
  };
});
