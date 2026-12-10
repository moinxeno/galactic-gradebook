import type { Student } from '@/types/domain'

/**
 * Ten trainees of the Jedi Temple. More academies follow in chapter 15.
 * The login is the lowercased last name (see `toUsername` in lib/strings.ts).
 */
const ROSTER = [
  { id: 's01', firstName: 'Ahsoka', lastName: 'Tano' },
  { id: 's02', firstName: 'Kanan', lastName: 'Jarrus' },
  { id: 's03', firstName: 'Barriss', lastName: 'Offee' },
  { id: 's04', firstName: 'Ezra', lastName: 'Bridger' },
  { id: 's05', firstName: 'Cal', lastName: 'Kestis' },
  { id: 's06', firstName: 'Quinlan', lastName: 'Vos' },
  { id: 's07', firstName: 'Depa', lastName: 'Billaba' },
  { id: 's08', firstName: 'Luminara', lastName: 'Unduli' },
  { id: 's09', firstName: 'Bastila', lastName: 'Shan' },
  { id: 's10', firstName: 'Reva', lastName: 'Sevander' },
] as const satisfies readonly { id: string; firstName: string; lastName: string }[]

export const STUDENTS = ROSTER.map<Student>((person, index) => ({
  ...person,
  role: 'student',
  // 2400001, 2400002, ... - padStart pads with zeros on the left.
  matriculationNumber: `24${String(index + 1).padStart(5, '0')}`,
}))
