export interface Subject {
  id: string
  name: string
  ects: number
  lecturer?: { name: string; email?: string }
}

export function withEcts(subject: Subject, ects: number): Subject {
  // Spread copies all fields, the entry after it overwrites one of them.
  // The copy is SHALLOW: subject.lecturer still points to the same object.
  return { ...subject, ects }
}

export function lecturerName(subject: Subject): string {
  // ?. stops at undefined/null, ?? supplies the fallback.
  // Important: ?? applies ONLY to null/undefined - unlike ||, which would also
  // step in for '' and 0.
  return subject.lecturer?.name ?? 'unassigned'
}

export function lecturerEmail(subject: Subject): string | null {
  return subject.lecturer?.email ?? null
}

export function indexById(subjects: readonly Subject[]): Record<string, Subject> {
  return Object.fromEntries(subjects.map((subject) => [subject.id, subject]))
}

export function ectsPerLecturer(subjects: readonly Subject[]): Record<string, number> {
  return subjects.reduce<Record<string, number>>((acc, subject) => {
    const key = subject.lecturer?.name ?? 'unassigned'
    acc[key] = (acc[key] ?? 0) + subject.ects
    return acc
  }, {})
}

export function summary(subject: Subject): { id: string; name: string } {
  const { id, name } = subject
  return { id, name }
}

export function sameContent(a: Subject, b: Subject): boolean {
  return a.id === b.id && a.name === b.name && a.ects === b.ects
}
