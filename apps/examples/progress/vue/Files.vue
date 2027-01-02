<script setup lang="ts">
import { useLayer } from "@stainless-code/vue-layers";
import { ref } from "vue";

import { uploadToast } from "./upload";

const toast = useLayer(uploadToast);
const status = ref("No photo yet.");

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
  status.value = "The photo is there.";
}
</script>

<template>
  <button @click="upload">Upload a photo</button>
  <p role="status">{{ status }}</p>
</template>
