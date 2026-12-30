import { createStackHook } from "@stainless-code/react-layers";
import { act, render } from "@testing-library/react";
import { createStackHook as publishedCreateStackHook } from "react-layers-0.2.5";
import { describe } from "vitest";

import { describeAppLayerCores } from "../../core/tests-shared/app-layer-cores";
import type { ShowAppLayer } from "../../core/tests-shared/app-layer-cores";

function show(create: typeof createStackHook): ShowAppLayer {
  return async ({ client, options, onResolved }) => {
    const { StackProvider, AppLayer } = create({ stack: "s" });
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
    const settle = () => act(() => new Promise((r) => setTimeout(r, 10)));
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
  };
}

describeAppLayerCores(show(createStackHook));

describe("the published adapter 0.2.5", () => {
  const published = publishedCreateStackHook as unknown;
  describeAppLayerCores(show(published as typeof createStackHook), {
    cores: ["current"],
    // It knows only the error class of its own core.
    afterCancelAll: ["LayerCancelledError"],
  });
});
