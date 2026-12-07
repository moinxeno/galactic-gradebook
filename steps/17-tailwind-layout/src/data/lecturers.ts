import type { Lecturer } from '@/types/domain'

/**
 * One instructor per academy. The login is the lowercased last name - see
 * `toUsername` in lib/strings.ts.
 */
export const LECTURERS = [
  {
    id: 'd01',
    firstName: 'Yoda',
    lastName: 'Yoda',
    academicTitle: 'Grand Master of the Order',
    role: 'lecturer',
    academyId: 'jedi',
  },
  {
    id: 'd02',
    firstName: 'Darth',
    lastName: 'Bane',
    academicTitle: 'Dark Lord of the Sith',
    role: 'lecturer',
    academyId: 'sith',
  },
  {
    id: 'd03',
    firstName: 'Mitth’raw’nuruodo',
    lastName: 'Thrawn',
    academicTitle: 'Grand Admiral',
    role: 'lecturer',
    academyId: 'empire',
  },
  {
    id: 'd04',
    firstName: 'Leia',
    lastName: 'Organa',
    academicTitle: 'General of the Alliance',
    role: 'lecturer',
    academyId: 'rebels',
  },
] as const satisfies readonly Lecturer[]
