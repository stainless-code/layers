import { LayerClient } from "@stainless-code/layers";
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LayersDevtoolsPanel } from "../src/ReactLayersDevtools";

// Elsewhere the panel does nothing. It decides when it is imported.
vi.hoisted(() => {
  process.env.NODE_ENV = "development";
});

/** Passes events on like the bus of TanStack Devtools, which is there before the panel. */
function startBus(): () => void {
  const stop = new AbortController();
  const on = (type: string, listener: (event: CustomEvent) => void) =>
    window.addEventListener(type, listener as EventListener, stop);
  on("tanstack-connect", () => {
    window.dispatchEvent(new CustomEvent("tanstack-connect-success"));
  });
  on("tanstack-dispatch-event", ({ detail }) => {
    window.dispatchEvent(new CustomEvent(detail.type, { detail }));
  });
  return () => stop.abort();
}

let stopBus: () => void;
beforeEach(() => {
  stopBus = startBus();
});
afterEach(() => {
  cleanup();
  stopBus();
});

describe("LayersDevtoolsPanel, opened for the first time", () => {
  it("shows what is open as soon as its content has loaded", async () => {
    const client = new LayerClient();
    void client.open({ key: ["open-before"], payload: 1, stack: "confirm" });

    const { container } = render(<LayersDevtoolsPanel client={client} />);
    // Nothing opens or closes from here on.
    await waitFor(() => expect(container.textContent).toMatch(/confirm|yet/), {
      timeout: 5000,
    });
    expect(container.textContent).toContain("open-before");
    expect(container.textContent).not.toContain("No stacks yet");
  });
});
