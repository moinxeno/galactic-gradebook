<script setup lang="ts">
defineProps<{
  title: string
  description?: string
}>()
</script>

<template>
  <div class="px-4 py-12 text-center">
    <p class="text-sm font-medium text-slate-800">{{ title }}</p>
    <p v-if="description" class="mx-auto mt-1 max-w-md text-sm text-slate-500">
      {{ description }}
    </p>
    <!-- Room for an action, e.g. a link back. Empty if nobody fills it. -->
    <div class="mt-4">
      <slot />
    </div>
  </div>
</template>
