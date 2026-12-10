<script setup lang="ts">
import { computed } from 'vue'
import { formatGrade, gradeLabel } from '@/lib/grades'
import type { Grade } from '@/types/domain'

// Destructuring props with a default: `highlight` is `false` unless set.
const { grade, highlight = false } = defineProps<{
  grade: Grade | null
  highlight?: boolean
}>()

const title = computed(() => (grade === null ? 'Not assessed yet' : gradeLabel(grade)))
</script>

<template>
  <span class="badge" :class="{ highlight }" :title="title">{{ formatGrade(grade) }}</span>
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

.highlight {
  outline: 2px solid #0369a1;
  outline-offset: 2px;
  font-weight: 600;
}
</style>
