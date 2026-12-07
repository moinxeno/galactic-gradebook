import type { Lecturer } from '@/types/domain'

/**
 * One instructor for now. The login is the lowercased last name - see
 * `toUsername` in lib/strings.ts.
 */
export const LECTURERS = [
  {
    id: 'd01',
    firstName: 'Yoda',
    lastName: 'Yoda',
    academicTitle: 'Grand Master of the Order',
    role: 'lecturer',
  },
] as const satisfies readonly Lecturer[]
