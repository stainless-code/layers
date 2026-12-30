import { createLayer, LayerClient } from "@stainless-code/react-layers";

import { uploadToast } from "../progress/react/upload";

const client = new LayerClient();

// #region code
const toastOf = (id: string) =>
  createLayer({ ...uploadToast, key: ["upload", id] }, client);

void toastOf("photo.jpg").upsert({ file: "photo.jpg", percent: 0 });
toastOf("photo.jpg").update({ percent: 40 });
// #endregion
