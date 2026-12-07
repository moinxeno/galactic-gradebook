import type { Subject } from '@/types/domain'

/**
 * Six subjects across four semesters.
 *
 * `satisfies` instead of `: readonly Subject[]`: the compiler checks the
 * structure against `Subject`, but keeps the narrow literal types.
 */
export const SUBJECTS = [
  { id: 'f01', name: 'Force Control', shortName: 'MK', semester: 1, ects: 6 },
  { id: 'f02', name: 'Lightsaber Forms I', shortName: 'LSF1', semester: 1, ects: 6 },
  { id: 'f03', name: 'Meditation and Mindfulness', shortName: 'MED', semester: 2, ects: 4 },
  { id: 'f04', name: 'History of the Order', shortName: 'GDO', semester: 2, ects: 4 },
  { id: 'f05', name: 'Galactic Diplomacy', shortName: 'DIP', semester: 3, ects: 5 },
  { id: 'f06', name: 'Mind Influence', shortName: 'GED', semester: 4, ects: 5 },
] as const satisfies readonly Subject[]
