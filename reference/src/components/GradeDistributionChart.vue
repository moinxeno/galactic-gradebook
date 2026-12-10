<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { GRADES, type Grade } from '@/types/domain'
import type { GradeDistribution } from '@/lib/grades'

/**
 * The cohort comparison as a bar chart - deliberately without a chart
 * library. Five bars whose height is a percentage are plain CSS; a library
 * for that would be ~100 kB nobody needs.
 */
const { distribution, ownGrade = null } = defineProps<{
  distribution: GradeDistribution
  ownGrade?: Grade | null
}>()

const { t } = useI18n()

// Tailwind can't find class names assembled at runtime (`bg-grade-${grade}`
// would simply not be in the finished CSS). Hence a written-out mapping.
const BAR_CLASSES: Record<Grade, string> = {
  1: 'bg-grade-1',
  2: 'bg-grade-2',
  3: 'bg-grade-3',
  4: 'bg-grade-4',
  5: 'bg-grade-5',
}

const total = computed(() => Object.values(distribution).reduce((sum, count) => sum + count, 0))

/** Tallest bar - everything scales to it, so the tallest is always 100 %. */
const peak = computed(() => Math.max(...Object.values(distribution), 1))

const bars = computed(() =>
  GRADES.map((grade) => ({
    grade,
    count: distribution[grade],
    heightPercent: (distribution[grade] / peak.value) * 100,
    share: total.value === 0 ? 0 : Math.round((distribution[grade] / total.value) * 100),
    isOwn: grade === ownGrade,
  })),
)
</script>

<template>
  <div>
    <div class="flex items-end gap-2 sm:gap-4">
      <div v-for="bar in bars" :key="bar.grade" class="flex flex-1 flex-col items-center gap-2">
        <span class="text-xs font-medium text-ink-soft tabular-nums">{{ bar.count }}</span>

        <!--
          This "track" needs a FIXED height (h-36). A percentage height always
          refers to the parent's height - if that is `auto`, the browser has
          nothing to measure against and the bar stays invisible. That's why
          the labels sit outside the track: otherwise they would count towards
          the reference height and 100 % would overflow.
        -->
        <div class="flex h-36 w-full items-end">
          <!-- Inline :style is right here: the value is computed. Classes for everything else. -->
          <div
            class="w-full rounded-t-md transition-[height] duration-300"
            :class="[
              BAR_CLASSES[bar.grade],
              bar.count === 0 && 'opacity-25',
              bar.isOwn && 'ring-2 ring-ink',
            ]"
            :style="{ height: `${Math.max(bar.heightPercent, 2)}%` }"
            role="img"
            :aria-label="
              t('student.barLabel', {
                grade: bar.grade,
                label: t(`grades.labels.${bar.grade}`),
                count: bar.count,
                total,
              })
            "
          />
        </div>

        <span
          class="text-sm font-semibold tabular-nums"
          :class="bar.isOwn ? 'text-link' : 'text-ink-soft'"
        >
          {{ bar.grade }}
        </span>
        <span class="text-xs text-ink-soft tabular-nums">{{ bar.share }} %</span>
      </div>
    </div>

    <p v-if="ownGrade !== null" class="mt-4 text-xs text-ink-soft">
      {{ t('student.ownBarNote') }}
    </p>
  </div>
</template>
