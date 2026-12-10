<script setup lang="ts">
defineProps<{
  grade: number | null
}>()

// A component never changes its parent's data. It announces what happened,
// and the parent decides. `remove: []` means: an event without payload.
const emit = defineEmits<{
  remove: []
}>()
</script>

<template>
  <span class="badge">
    {{ grade === null ? '–' : grade }}
    <button type="button" class="remove" aria-label="Remove" @click="emit('remove')">×</button>
  </span>
</template>

<!--
  `scoped` limits these rules to this component: Vue adds a unique attribute
  to the elements and to the selectors. From chapter 17 on, Tailwind classes
  replace this block - but you should have seen scoped CSS once.
-->
<style scoped>
.badge {
  display: inline-flex;
  min-width: 2rem;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  border-radius: 0.5rem;
  padding: 0.25rem 0.5rem;
  background: #e2e8f0;
  font-variant-numeric: tabular-nums;
}

.remove {
  color: #64748b;
}

.remove:hover {
  color: #dc2626;
}
</style>
