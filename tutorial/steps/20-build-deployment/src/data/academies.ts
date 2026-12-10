import type { Academy } from '@/types/domain'

/**
 * The four training paths.
 *
 * Everything worded lives here - labels, motto, grade labels. The views read
 * from this object instead of branching on the academy. A fifth academy would
 * be one entry here (and, from chapter 18 on, one color palette).
 *
 * A fan project for learning purposes. The names are trademarks of their
 * owners; only names are used, as test data.
 */
export const ACADEMIES = [
  {
    id: 'jedi',
    name: 'Jedi Temple, Coruscant',
    shortName: 'Jedi Temple',
    motto: 'Do. Or do not. There is no try.',
    lecturerLabel: 'Grand Master',
    studentLabel: 'Padawan',
    studentPlural: 'Padawans',
    subjectLabel: 'Path',
    gradeLabels: {
      1: 'One with the Force',
      2: 'Enlightened',
      3: 'In balance',
      4: 'Unsteady',
      5: 'Tempted by the dark side',
    },
  },
  {
    id: 'sith',
    name: 'Sith Academy, Korriban',
    shortName: 'Korriban',
    motto: 'Through passion, I gain strength.',
    lecturerLabel: 'Dark Lord',
    studentLabel: 'Acolyte',
    studentPlural: 'Acolytes',
    subjectLabel: 'Teaching',
    gradeLabels: {
      1: 'Fearsome',
      2: 'Merciless',
      3: 'Serviceable',
      4: 'Disappointing',
      5: 'Replaceable',
    },
  },
  {
    id: 'empire',
    name: 'Imperial Academy, Carida',
    shortName: 'Carida',
    motto: 'Order through strength.',
    lecturerLabel: 'Grand Admiral',
    studentLabel: 'Cadet',
    studentPlural: 'Cadets',
    subjectLabel: 'Course',
    gradeLabels: {
      1: 'Exemplary',
      2: 'Satisfactory',
      3: 'Adequate',
      4: 'Deficient',
      5: 'Retraining ordered',
    },
  },
  {
    id: 'rebels',
    name: 'Alliance Base, Yavin IV',
    shortName: 'Yavin IV',
    motto: 'Rebellions are built on hope.',
    lecturerLabel: 'General',
    studentLabel: 'Recruit',
    studentPlural: 'Recruits',
    subjectLabel: 'Class',
    gradeLabels: {
      1: 'Heroic',
      2: 'Strong',
      3: 'Solid',
      4: 'Shaky',
      5: 'Back to training',
    },
  },
] as const satisfies readonly Academy[]
