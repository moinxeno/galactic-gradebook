<script setup lang="ts">
defineProps<{
  label: string
  value: string
  // Optional: the `?` makes the prop `string | undefined`.
  hint?: string
}>()
</script>

<template>
  <div class="rounded-card border border-line bg-surface p-4">
    <p class="text-xs font-medium tracking-wide text-ink-soft uppercase">{{ label }}</p>
    <p class="mt-1 text-2xl font-semibold tabular-nums">{{ value }}</p>
    <p v-if="hint" class="mt-1 text-xs text-ink-soft">{{ hint }}</p>
  </div>
</template>
