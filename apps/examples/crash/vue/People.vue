<script setup lang="ts">
import { useLayer } from "@stainless-code/vue-layers";
import { ref } from "vue";

import { person, unprotected } from "./person";

// What a server sends when nobody has checked it.
const broken = {} as { name: string };

const safe = useLayer(person);
const unsafe = useLayer(unprotected);
const status = ref("Nobody asked yet.");

async function show(answer: Promise<boolean>) {
  status.value = "Waiting.";
  status.value = (await answer) ? "You saw it." : "It couldn’t be shown.";
}
</script>

<template>
  <button @click="show(safe.open({ name: 'Ada' }))">Ada</button>
  <button @click="show(safe.open(broken))">Protected</button>
  <button @click="show(unsafe.open(broken))">Unprotected</button>
  <p role="status">{{ status }}</p>
</template>
