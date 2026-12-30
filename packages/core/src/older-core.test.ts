import { expect, it } from "bun:test";

import * as published from "layers-0.2.4";

import type { LayerClient } from "./index";
import { createLayer, layerOptions } from "./index";

it("a handle works with the client of an older core", async () => {
  const client = new published.LayerClient() as unknown as LayerClient;
  const options = layerOptions<{ pct: number }, string>({ key: ["upload"] });
  const upload = createLayer(options, client);

  upload.update({ pct: 1 });
  expect(client.getStack("default").getSnapshot()).toHaveLength(0);

  const answer = upload.open({ pct: 0 });
  upload.update({ pct: 50 });
  expect(client.getStack("default").getSnapshot()[0]?.payload).toEqual({
    pct: 50,
  });
  await upload.dismiss("done");
  expect(await answer).toBe("done");
});

it("a handle leaves a layer with another key alone", async () => {
  const client = new published.LayerClient() as unknown as LayerClient;
  const a = createLayer(layerOptions<number, string>({ key: ["a"] }), client);
  const b = createLayer(layerOptions<number, string>({ key: ["b"] }), client);
  void a.open(1);
  void b.open(1);
  expect(await a.dismiss("x", { id: b.current!.id })).toBe(false);
  expect(client.getStack("default").getSnapshot()).toHaveLength(2);
});
