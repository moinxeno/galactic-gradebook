import type { Subject } from '@/types/domain'

/**
 * Six subjects per academy, spread across four semesters.
 *
 * The **name** lives in the locale files under `subjects.<id>` - it's a
 * descriptive title and gets translated. The short name stays here: it's an
 * identifier like a module number, and a real university doesn't translate
 * those either.
 *
 * `satisfies` instead of `: readonly Subject[]`: the compiler checks the
 * structure against `Subject`, but keeps the narrow literal types.
 */
export const SUBJECTS = [
  // --- Jedi Temple, Coruscant ---
  { id: 'f01', shortName: 'MK', semester: 1, ects: 6, academyId: 'jedi' },
  {
    id: 'f02',
    shortName: 'LSF1',
    semester: 1,
    ects: 6,
    academyId: 'jedi',
  },
  {
    id: 'f03',
    shortName: 'MED',
    semester: 2,
    ects: 4,
    academyId: 'jedi',
  },
  {
    id: 'f04',
    shortName: 'GDO',
    semester: 2,
    ects: 4,
    academyId: 'jedi',
  },
  {
    id: 'f05',
    shortName: 'DIP',
    semester: 3,
    ects: 5,
    academyId: 'jedi',
  },
  { id: 'f06', shortName: 'GED', semester: 4, ects: 5, academyId: 'jedi' },

  // --- Sith Academy, Korriban ---
  {
    id: 'f07',
    shortName: 'BDZ',
    semester: 1,
    ects: 6,
    academyId: 'sith',
  },
  {
    id: 'f08',
    shortName: 'SPR',
    semester: 1,
    ects: 4,
    academyId: 'sith',
  },
  {
    id: 'f09',
    shortName: 'JUY',
    semester: 2,
    ects: 6,
    academyId: 'sith',
  },
  { id: 'f10', shortName: 'RDZ', semester: 2, ects: 4, academyId: 'sith' },
  { id: 'f11', shortName: 'ALC', semester: 3, ects: 6, academyId: 'sith' },
  {
    id: 'f12',
    shortName: 'EIN',
    semester: 4,
    ects: 5,
    academyId: 'sith',
  },

  // --- Imperial Academy, Carida ---
  { id: 'f13', shortName: 'EXD', semester: 1, ects: 4, academyId: 'empire' },
  {
    id: 'f14',
    shortName: 'DOK',
    semester: 1,
    ects: 4,
    academyId: 'empire',
  },
  {
    id: 'f15',
    shortName: 'TIE',
    semester: 2,
    ects: 6,
    academyId: 'empire',
  },
  {
    id: 'f16',
    shortName: 'NAW',
    semester: 2,
    ects: 5,
    academyId: 'empire',
  },
  { id: 'f17', shortName: 'FLT', semester: 3, ects: 6, academyId: 'empire' },
  {
    id: 'f18',
    shortName: 'SZS',
    semester: 4,
    ects: 6,
    academyId: 'empire',
  },

  // --- Alliance Base, Yavin IV ---
  {
    id: 'f19',
    shortName: 'AMW',
    semester: 1,
    ects: 5,
    academyId: 'rebels',
  },
  { id: 'f20', shortName: 'BVT', semester: 1, ects: 4, academyId: 'rebels' },
  {
    id: 'f21',
    shortName: 'XFK',
    semester: 2,
    ects: 6,
    academyId: 'rebels',
  },
  {
    id: 'f22',
    shortName: 'FFV',
    semester: 2,
    ects: 5,
    academyId: 'rebels',
  },
  {
    id: 'f23',
    shortName: 'NAV',
    semester: 3,
    ects: 5,
    academyId: 'rebels',
  },
  {
    id: 'f24',
    shortName: 'EHF',
    semester: 4,
    ects: 4,
    academyId: 'rebels',
  },
] as const satisfies readonly Subject[]
