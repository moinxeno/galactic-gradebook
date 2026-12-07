import type { Subject } from '@/types/domain'

/**
 * Six subjects per academy, spread across four semesters.
 *
 * `satisfies` instead of `: readonly Subject[]`: the compiler checks the
 * structure against `Subject`, but keeps the narrow literal types.
 */
export const SUBJECTS = [
  // --- Jedi Temple, Coruscant ---
  { id: 'f01', name: 'Force Control', shortName: 'MK', semester: 1, ects: 6, academyId: 'jedi' },
  {
    id: 'f02',
    name: 'Lightsaber Forms I',
    shortName: 'LSF1',
    semester: 1,
    ects: 6,
    academyId: 'jedi',
  },
  {
    id: 'f03',
    name: 'Meditation and Mindfulness',
    shortName: 'MED',
    semester: 2,
    ects: 4,
    academyId: 'jedi',
  },
  {
    id: 'f04',
    name: 'History of the Order',
    shortName: 'GDO',
    semester: 2,
    ects: 4,
    academyId: 'jedi',
  },
  {
    id: 'f05',
    name: 'Galactic Diplomacy',
    shortName: 'DIP',
    semester: 3,
    ects: 5,
    academyId: 'jedi',
  },
  { id: 'f06', name: 'Mind Influence', shortName: 'GED', semester: 4, ects: 5, academyId: 'jedi' },

  // --- Sith Academy, Korriban ---
  {
    id: 'f07',
    name: 'Mastery of Anger',
    shortName: 'BDZ',
    semester: 1,
    ects: 6,
    academyId: 'sith',
  },
  {
    id: 'f08',
    name: 'Ancient Sith Language',
    shortName: 'SPR',
    semester: 1,
    ects: 4,
    academyId: 'sith',
  },
  {
    id: 'f09',
    name: 'Combat Form Juyo',
    shortName: 'JUY',
    semester: 2,
    ects: 6,
    academyId: 'sith',
  },
  { id: 'f10', name: 'The Rule of Two', shortName: 'RDZ', semester: 2, ects: 4, academyId: 'sith' },
  { id: 'f11', name: 'Sith Alchemy', shortName: 'ALC', semester: 3, ects: 6, academyId: 'sith' },
  {
    id: 'f12',
    name: 'Influence and Persuasion',
    shortName: 'EIN',
    semester: 4,
    ects: 5,
    academyId: 'sith',
  },

  // --- Imperial Academy, Carida ---
  { id: 'f13', name: 'Drill Duty', shortName: 'EXD', semester: 1, ects: 4, academyId: 'empire' },
  {
    id: 'f14',
    name: 'Imperial Doctrine',
    shortName: 'DOK',
    semester: 1,
    ects: 4,
    academyId: 'empire',
  },
  {
    id: 'f15',
    name: 'TIE Basic Training',
    shortName: 'TIE',
    semester: 2,
    ects: 6,
    academyId: 'empire',
  },
  {
    id: 'f16',
    name: 'Signals and Intelligence',
    shortName: 'NAW',
    semester: 2,
    ects: 5,
    academyId: 'empire',
  },
  { id: 'f17', name: 'Fleet Tactics', shortName: 'FLT', semester: 3, ects: 6, academyId: 'empire' },
  {
    id: 'f18',
    name: 'Star Destroyer Systems',
    shortName: 'SZS',
    semester: 4,
    ects: 6,
    academyId: 'empire',
  },

  // --- Alliance Base, Yavin IV ---
  {
    id: 'f19',
    name: 'Astromech Maintenance',
    shortName: 'AMW',
    semester: 1,
    ects: 5,
    academyId: 'rebels',
  },
  { id: 'f20', name: 'Base Defence', shortName: 'BVT', semester: 1, ects: 4, academyId: 'rebels' },
  {
    id: 'f21',
    name: 'X-wing Flight Training',
    shortName: 'XFK',
    semester: 2,
    ects: 6,
    academyId: 'rebels',
  },
  {
    id: 'f22',
    name: 'Field Comms and Encryption',
    shortName: 'FFV',
    semester: 2,
    ects: 5,
    academyId: 'rebels',
  },
  {
    id: 'f23',
    name: 'Navigation off the Lanes',
    shortName: 'NAV',
    semester: 3,
    ects: 5,
    academyId: 'rebels',
  },
  {
    id: 'f24',
    name: 'Field First Aid',
    shortName: 'EHF',
    semester: 4,
    ects: 4,
    academyId: 'rebels',
  },
] as const satisfies readonly Subject[]
