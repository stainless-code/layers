<script setup lang="ts">
import type { LayerComponentProps } from "@stainless-code/vue-layers";
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogContent,
  AlertDialogTitle,
} from "@ui-sdk/vue/alert-dialog";

interface Question {
  title: string;
  action: string;
}

defineProps<LayerComponentProps<Question, boolean>>();
</script>

<template>
  <AlertDialog
    :open="transition === 'settled'"
    @open-change="(open) => !open && call.end(false)"
    @open-change-complete="(open) => !open && call.settle()"
  >
    <AlertDialogBackdrop class="backdrop" />
    <AlertDialogContent class="popup">
      <AlertDialogTitle>{{ payload.title }}</AlertDialogTitle>
      <button @click="call.end(false)">Keep it</button>
      <button @click="call.end(true)">{{ payload.action }}</button>
    </AlertDialogContent>
  </AlertDialog>
</template>
