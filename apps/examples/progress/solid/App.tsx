import {
  LayerClient,
  LayerClientContext,
  StackOutlet,
  useLayer,
} from "@stainless-code/solid-layers";
import { createSignal } from "solid-js";

import { uploadToast } from "./upload";

/** Stands for your upload, and tells how far it is. */
async function send(onProgress: (percent: number) => void) {
  for (let percent = 10; percent <= 100; percent += 10) {
    await new Promise((resolve) => setTimeout(resolve, 200));
    onProgress(percent);
  }
}

function Files() {
  const toast = useLayer(uploadToast);
  const [status, setStatus] = createSignal("No photo yet.");

  async function upload() {
    void toast.upsert({ file: "photo.jpg", percent: 0 });
    await send((percent) => toast.update({ percent }));
    void toast.dismiss();
    setStatus("The photo is there.");
  }

  return (
    <>
      <button onClick={upload}>Upload a photo</button>
      <p role="status">{status()}</p>
    </>
  );
}

export default function App() {
  return (
    <LayerClientContext.Provider value={new LayerClient()}>
      <Files />
      <div class="toasts" aria-live="polite">
        <StackOutlet stack="toasts" />
      </div>
    </LayerClientContext.Provider>
  );
}
