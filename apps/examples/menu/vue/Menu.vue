<script setup lang="ts">
import type { LayerComponentProps } from "@stainless-code/vue-layers";
import { onBeforeUnmount, onMounted, useTemplateRef } from "vue";

import { popUp } from "./pop-up";

import "./menu.css";

interface MenuProps {
  button: HTMLButtonElement;
  items: string[];
}

const props = defineProps<LayerComponentProps<MenuProps, string | undefined>>();

const menu = useTemplateRef("menu");
let hide = () => {};

onMounted(() => {
  const { call, payload } = props;
  hide = popUp(menu.value!, payload.button, () => void call.end(undefined));
});
onBeforeUnmount(() => hide());
</script>

<template>
  <div ref="menu" class="menu" popover="auto" role="menu">
    <button
      v-for="item in payload.items"
      :key="item"
      role="menuitem"
      tabindex="-1"
      @click="call.end(item)"
    >
      {{ item }}
    </button>
  </div>
</template>
