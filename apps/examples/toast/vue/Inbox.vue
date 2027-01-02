<script setup lang="ts">
import { useLayer } from "@stainless-code/vue-layers";
import { ref } from "vue";

import { toast } from "./toast";

const { open } = useLayer(toast);
const letters = ref(3);

async function archive() {
  letters.value -= 1;
  const undo = await open({ text: "Letter archived" });
  if (undo) letters.value += 1;
}
</script>

<template>
  <button :disabled="letters === 0" @click="archive">Archive a letter</button>
  <p role="status">Letters in your inbox: {{ letters }}.</p>
</template>
