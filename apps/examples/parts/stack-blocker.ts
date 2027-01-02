import { LayerClient } from "@stainless-code/layers";

declare const upload: { isRunning: boolean };

const client = new LayerClient();

// #region code
const remove = client.getStack().addBlocker((layer) => {
  if (layer.key[0] === "upload") return !upload.isRunning;
  return true;
});
// #endregion

export { remove };
