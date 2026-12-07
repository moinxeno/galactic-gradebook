import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { average, distribution, gradedCount, passRate } from '@/lib/grades'
import type { Grade } from '@/types/domain'

/**
 * Bundles the metrics for a list of grades as `computed`s.
 *
 * `MaybeRefOrGetter<T>` is the usual signature for composable inputs: you may
 * pass a plain value, a `ref` or a function. `toValue()` unwraps all three.
 * That keeps reactivity intact - with `(grades: Grade[])` as the parameter,
 * the value would be frozen at call time and the stats would never update.
 */
export function useGradeStats(source: MaybeRefOrGetter<readonly (Grade | null)[]>) {
  const grades = computed(() => toValue(source))

  return {
    grades,
    /** Number of grades actually assigned. */
    count: computed(() => gradedCount(grades.value)),
    /** Total number of places, including the ones not assessed yet. */
    total: computed(() => grades.value.length),
    /** Average, or `null` when nothing has been assessed yet. */
    average: computed(() => average(grades.value)),
    /** How often each grade 1..5 occurs. */
    distribution: computed(() => distribution(grades.value)),
    /** Pass rate in percent, or `null`. */
    passRate: computed(() => passRate(grades.value)),
    /** Tallest bar in the chart - the basis for scaling. */
    peak: computed(() => Math.max(...Object.values(distribution(grades.value)), 1)),
    isEmpty: computed(() => gradedCount(grades.value) === 0),
    isComplete: computed(
      () => grades.value.length > 0 && gradedCount(grades.value) === grades.value.length,
    ),
  }
}
