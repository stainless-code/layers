<script setup lang="ts">
import { useLayer } from "@stainless-code/vue-layers";
import { ref } from "vue";

import { step } from "./step";

const steps = [
  { title: "Welcome", text: "This is where your projects are." },
  { title: "Search", text: "Press / to find one." },
  { title: "Share", text: "Invite somebody with the button on top." },
];

const dialog = useLayer(step);
const status = ref("Three steps are waiting.");

async function start() {
  const answers = steps.map((payload) => dialog.open(payload));
  let seen = 0;
  for (const answer of answers) {
    if ((await answer) === "next") seen += 1;
    else await dialog.stack.dismissAll("skip");
  }
  status.value = `You saw ${seen} of ${steps.length} steps.`;
}
</script>

<template>
  <button @click="start">Start the tour</button>
  <p role="status">{{ status }}</p>
</template>
