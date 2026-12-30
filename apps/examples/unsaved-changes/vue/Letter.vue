<script setup lang="ts">
import { useLayer } from "@stainless-code/vue-layers";
import { ref } from "vue";

import { leave } from "./leave";

const dialog = useLayer(leave);
const saved = ref("Dear Ada,");
const text = ref(saved.value);
const isWriting = ref(true);

async function goToInbox() {
  if (text.value !== saved.value) {
    const answer = await dialog.open(undefined);
    if (answer === "stay") return;
    if (answer === "save") saved.value = text.value;
    else text.value = saved.value;
  }
  isWriting.value = false;
}
</script>

<template>
  <template v-if="isWriting">
    <label>Your letter <input v-model="text" /></label>
    <button @click="goToInbox">Inbox</button>
  </template>
  <template v-else>
    <p role="status">In your inbox: {{ saved }}</p>
    <button @click="isWriting = true">Write</button>
  </template>
</template>
