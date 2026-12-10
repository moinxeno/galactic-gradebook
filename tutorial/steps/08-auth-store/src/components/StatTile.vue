<script setup lang="ts">
defineProps<{
  label: string
  value: string
  // Optional: the `?` makes the prop `string | undefined`.
  hint?: string
}>()
</script>

<template>
  <div class="rounded-lg border border-slate-200 bg-white p-4">
    <p class="text-xs font-medium tracking-wide text-slate-500 uppercase">{{ label }}</p>
    <p class="mt-1 text-2xl font-semibold tabular-nums">{{ value }}</p>
    <p v-if="hint" class="mt-1 text-xs text-slate-500">{{ hint }}</p>
  </div>
</template>
