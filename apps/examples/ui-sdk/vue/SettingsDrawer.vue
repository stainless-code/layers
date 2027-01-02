<script setup lang="ts">
import { useLayerGroup } from "@stainless-code/vue-layers";
import type { LayerComponentProps } from "@stainless-code/vue-layers";
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
} from "@ui-sdk/vue/drawer";

import { confirm } from "./confirm";

type Answer = "deleted" | undefined;

const props = defineProps<LayerComponentProps<{ project: string }, Answer>>();
const inside = useLayerGroup(props.call);

async function remove() {
  const ok = await inside.open({
    ...confirm,
    payload: { title: `Delete ${props.payload.project}?`, action: "Delete" },
  });
  if (ok) void props.call.end("deleted");
}
</script>

<template>
  <Drawer
    side="right"
    :open="transition === 'settled'"
    @open-change="(open) => !open && call.end()"
    @open-change-complete="(open) => !open && call.settle()"
  >
    <DrawerBackdrop class="backdrop" />
    <DrawerContent class="popup drawer">
      <DrawerTitle>Settings of {{ payload.project }}</DrawerTitle>
      <button @click="remove">Delete project</button>
      <DrawerClose>Close</DrawerClose>
      <inside.Outlet />
    </DrawerContent>
  </Drawer>
</template>
