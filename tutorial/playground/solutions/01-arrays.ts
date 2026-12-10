export type Grade = 1 | 2 | 3 | 4 | 5

export interface Student {
  name: string
  grades: Grade[]
}

const TEXTS: Record<Grade, string> = {
  1: 'very good',
  2: 'good',
  3: 'satisfactory',
  4: 'sufficient',
  5: 'insufficient',
}

export function goodGrades(grades: readonly Grade[]): Grade[] {
  return grades.filter((grade) => grade <= 3)
}

export function asText(grades: readonly Grade[]): string[] {
  return grades.map((grade) => TEXTS[grade])
}

export function sum(grades: readonly Grade[]): number {
  // The second argument (0) is the start value. Without it reduce throws a
  // TypeError for an empty array.
  return grades.reduce((total, grade) => total + grade, 0)
}

export function average(grades: readonly Grade[]): number | null {
  if (grades.length === 0) return null
  return sum(grades) / grades.length
}

export function findStudent(all: readonly Student[], name: string): Student | undefined {
  return all.find((student) => student.name === name)
}

export function hasFailures(all: readonly Student[]): boolean {
  return all.some((student) => student.grades.includes(5))
}

export function sortByAverage(all: readonly Student[]): Student[] {
  // [...all] makes a shallow copy - otherwise sort would reorder the original.
  // That is the most common beginner's mistake with sort.
  return [...all].sort((a, b) => (average(a.grades) ?? 99) - (average(b.grades) ?? 99))
}

export function distribution(grades: readonly Grade[]): Record<Grade, number> {
  const start: Record<Grade, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }

  return grades.reduce((acc, grade) => {
    acc[grade] += 1
    return acc
  }, start)
}

export function allGrades(all: readonly Student[]): Grade[] {
  return all.flatMap((student) => student.grades)
}
