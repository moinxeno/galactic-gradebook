<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatGrade } from '@/lib/grades'
import type { Grade } from '@/types/domain'

// Destructuring props with a default: `highlight` is `false` unless set.
const { grade, highlight = false } = defineProps<{
  grade: Grade | null
  highlight?: boolean
}>()

// Tailwind can't find class names assembled at runtime (`bg-grade-${grade}`
// would simply not be in the finished CSS). Hence a written-out mapping.
const GRADE_CLASSES: Record<Grade, string> = {
  1: 'bg-grade-1 text-white',
  2: 'bg-grade-2 text-white',
  3: 'bg-grade-3 text-ink',
  4: 'bg-grade-4 text-white',
  5: 'bg-grade-5 text-white',
}

const classes = computed(() =>
  grade === null ? 'bg-surface-2 text-ink-soft' : GRADE_CLASSES[grade],
)

const { t } = useI18n()

// The neutral labels, translated - the academy's own wording is in the views.
const title = computed(() =>
  grade === null ? t('grades.notAssessedTitle') : t(`grades.labels.${grade}`),
)
</script>

<template>
  <!-- The scoped CSS from chapter 02 is gone: the tokens do the job now. -->
  <span
    class="inline-flex h-8 w-8 items-center justify-center rounded-card text-sm font-semibold tabular-nums"
    :class="[classes, highlight && 'ring-2 ring-brand-600 ring-offset-2 ring-offset-surface']"
    :title="title"
  >
    {{ formatGrade(grade) }}
  </span>
</template>
