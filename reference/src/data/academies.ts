import type { Academy } from '@/types/domain'

/**
 * The four training paths - the structure only.
 *
 * Names, mottos, labels and grade labels live in `src/i18n/locales/*.json`,
 * because they differ per language. The order here is the order on screen.
 *
 * A fan project for learning purposes. The names are trademarks of their
 * owners; only names are used, as test data.
 */
export const ACADEMIES = [
  { id: 'jedi' },
  { id: 'sith' },
  { id: 'empire' },
  { id: 'rebels' },
] as const satisfies readonly Academy[]
