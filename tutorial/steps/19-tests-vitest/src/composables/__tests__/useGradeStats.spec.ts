import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { useGradeStats } from '@/composables/useGradeStats'
import type { Grade } from '@/types/domain'

describe('useGradeStats', () => {
  it('computes over a plain list', () => {
    const stats = useGradeStats([1, 2, 3, null])

    expect(stats.count.value).toBe(3)
    expect(stats.total.value).toBe(4)
    expect(stats.average.value).toBe(2)
    expect(stats.isComplete.value).toBe(false)
  })

  it('follows changes to a ref', () => {
    const grades = ref<(Grade | null)[]>([5, 5])
    const stats = useGradeStats(grades)

    expect(stats.average.value).toBe(5)

    // This is the actual point: the metrics are computed and update when the
    // source changes. Had the composable taken a plain array, the value would
    // stay at 5.
    grades.value = [1, 1]

    expect(stats.average.value).toBe(1)
    expect(stats.passRate.value).toBe(100)
  })

  it('follows a getter too', () => {
    const grades = ref<(Grade | null)[]>([4])
    const stats = useGradeStats(() => grades.value)

    grades.value = [4, 5]

    expect(stats.distribution.value).toEqual({ 1: 0, 2: 0, 3: 0, 4: 1, 5: 1 })
  })

  it('copes with an empty list', () => {
    const stats = useGradeStats([])

    expect(stats.isEmpty.value).toBe(true)
    expect(stats.average.value).toBeNull()
    // peak is at least 1, so the chart never divides by 0.
    expect(stats.peak.value).toBe(1)
  })
})
