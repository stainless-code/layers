import { createStackHook } from "@stainless-code/preact-layers";
import { render } from "@testing-library/preact";

import { describeAppLayerCores } from "../../core/tests-shared/app-layer-cores";

const settle = () => new Promise<void>((r) => setTimeout(r, 40));

describeAppLayerCores(async ({ client, options, onResolved }) => {
  const { StackProvider, AppLayer } = createStackHook({ stack: "s" });
  const ui = (open: boolean) => (
    <StackProvider client={client}>
      <AppLayer
        options={options}
        open={open}
        payload={1}
        onResolved={onResolved}
      />
    </StackProvider>
  );
  const view = render(ui(false));
  return {
    setOpen: async (open) => {
      view.rerender(ui(open));
      await settle();
    },
    unmount: async () => {
      view.unmount();
      await settle();
    },
  };
});
