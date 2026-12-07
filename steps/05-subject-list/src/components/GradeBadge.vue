<script setup lang="ts">
import { formatGrade } from '@/lib/grades'
import type { Grade } from '@/types/domain'

defineProps<{
  grade: Grade | null
}>()
</script>

<template>
  <span class="badge">{{ formatGrade(grade) }}</span>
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
  justify-content: center;
  border-radius: 0.5rem;
  padding: 0.25rem 0.5rem;
  background: #e2e8f0;
  font-variant-numeric: tabular-nums;
}
</style>
