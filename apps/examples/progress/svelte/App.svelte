<script lang="ts">
  import {
    createLayer,
    setLayerClient,
    useStack,
  } from "@stainless-code/svelte-layers";

  import { uploadToast } from "./upload";
  import type { Upload } from "./upload";

  setLayerClient();
  const toasts = useStack({ stack: "toasts" });
  const toast = createLayer(uploadToast);
  let status = $state("No photo yet.");

  /** Stands for your upload, and tells how far it is. */
  async function send(onProgress: (percent: number) => void) {
    for (let percent = 10; percent <= 100; percent += 10) {
      await new Promise((resolve) => setTimeout(resolve, 200));
      onProgress(percent);
    }
  }

  async function upload() {
    void toast.upsert({ file: "photo.jpg", percent: 0 });
    await send((percent) => toast.update({ percent }));
    void toast.dismiss();
    status = "The photo is there.";
  }
</script>

<button onclick={upload}>Upload a photo</button>
<p role="status">{status}</p>

<div class="toasts" aria-live="polite">
  {#each toasts.current as layer (layer.id)}
    {@const { file, percent } = layer.payload as Upload}
    <label class="toast">{file} <progress max="100" value={percent}></progress></label>
  {/each}
</div>
