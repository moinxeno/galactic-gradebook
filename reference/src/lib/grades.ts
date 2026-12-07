import { GRADES, type Grade } from '@/types/domain'

/** Distribution: how often each grade occurs. */
export type GradeDistribution = Record<Grade, number>

/**
 * Neutral labels for language-free use - `lib/` knows no translator. The app
 * always passes a translated table: the academy's, or `grades.labels` from the
 * locale files.
 */
const DEFAULT_GRADE_LABELS: Record<Grade, string> = {
  1: 'very good',
  2: 'good',
  3: 'satisfactory',
  4: 'sufficient',
  5: 'insufficient',
}

/**
 * Type guard from `unknown` to `Grade`.
 *
 * After `if (isGrade(x))`, TypeScript treats `x` as a `Grade` - the only clean
 * way to get from runtime data (form input, localStorage, an HTTP response)
 * into a narrow type.
 */
export function isGrade(value: unknown): value is Grade {
  return typeof value === 'number' && GRADES.includes(value as Grade)
}

/**
 * Parses form input into a grade.
 * Empty input -> `null` (= not assessed). Invalid input -> `undefined`.
 *
 * The distinction matters: "field cleared" is a valid action, "field contains
 * 7" is an error the UI has to report.
 */
export function parseGrade(input: string): Grade | null | undefined {
  const trimmed = input.trim()
  if (trimmed === '') return null

  // Number('') would be 0 - that's why the empty check comes first.
  const value = Number(trimmed.replace(',', '.'))
  return isGrade(value) ? value : undefined
}

/**
 * The label for a grade. The second parameter is optional - chapter 15 passes
 * in a table per academy. The function stays pure: it knows no academy, it
 * only gets handed a table.
 */
export function gradeLabel(
  grade: Grade,
  labels: Record<Grade, string> = DEFAULT_GRADE_LABELS,
): string {
  return labels[grade]
}

/** Display of a possibly missing grade. */
export function formatGrade(grade: Grade | null): string {
  return grade === null ? '–' : String(grade)
}

/** German grade notation with one decimal place: 2.3333 -> "2,3". */
export function formatAverage(value: number | null): string {
  return value === null ? '–' : value.toFixed(1).replace('.', ',')
}

/** A 5 counts as failed, everything else as passed. */
export function isPassing(grade: Grade): boolean {
  return grade <= 4
}

/**
 * Average across all *assigned* grades. `null` entries don't count (they are
 * not 0, they simply don't exist).
 * Returns `null` when there is nothing to average - never NaN to the outside.
 */
export function average(grades: readonly (Grade | null)[]): number | null {
  const given = grades.filter((grade): grade is Grade => grade !== null)
  if (given.length === 0) return null

  const sum = given.reduce((total, grade) => total + grade, 0)
  return sum / given.length
}

/** Counts per grade. Grades with no occurrence are in there with 0, not missing. */
export function distribution(grades: readonly (Grade | null)[]): GradeDistribution {
  const result = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } satisfies GradeDistribution

  for (const grade of grades) {
    if (grade !== null) result[grade] += 1
  }
  return result
}

/** Number of grades actually assigned. */
export function gradedCount(grades: readonly (Grade | null)[]): number {
  return grades.reduce<number>((count, grade) => (grade === null ? count : count + 1), 0)
}

/** Pass rate in percent (0-100), `null` without assigned grades. */
export function passRate(grades: readonly (Grade | null)[]): number | null {
  const given = grades.filter((grade): grade is Grade => grade !== null)
  if (given.length === 0) return null

  return (given.filter(isPassing).length / given.length) * 100
}
