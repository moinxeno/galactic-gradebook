import { describe, expect, it } from 'vitest'
import { AVAILABLE_LOCALES, DEFAULT_LOCALE, i18n, isSupportedLocale } from '@/i18n'
import { GRADES, type AcademyId } from '@/types/domain'
import { ACADEMIES } from '@/data/academies'
import { SUBJECTS } from '@/data/subjects'

/** Every key of an object as a flat list of paths: "login.title" and so on. */
function flatKeys(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix]

  return Object.entries(value).flatMap(([key, child]) =>
    flatKeys(child, prefix === '' ? key : `${prefix}.${key}`),
  )
}

const messages = i18n.global.messages.value as Record<string, Record<string, unknown>>
const locales = Object.keys(messages)

describe('locale files', () => {
  it('finds at least English and German', () => {
    expect(locales).toContain('en')
    expect(locales).toContain('de')
    expect(isSupportedLocale(DEFAULT_LOCALE)).toBe(true)
  })

  it('knows a display name for every file', () => {
    // The name lives IN the file (`_name`). Were it in a separate list in the
    // code, that would be the second place you forget when adding a language.
    expect(AVAILABLE_LOCALES).toHaveLength(locales.length)
    expect(AVAILABLE_LOCALES.every((entry) => entry.name.length > 0)).toBe(true)
  })

  /**
   * THE test of this project as far as languages go.
   *
   * It's the actual guarantee behind "a new language is just a file": whoever
   * adds `wookiee.json` and forgets three keys sees exactly those three here -
   * instead of a raw key on screen later. vue-i18n falls back silently.
   */
  it.each(locales.filter((code) => code !== DEFAULT_LOCALE))(
    'has the same keys in "%s" as in the default language',
    (code) => {
      const expected = new Set(flatKeys(messages[DEFAULT_LOCALE]))
      const actual = new Set(flatKeys(messages[code]))

      const missing = [...expected].filter((key) => !actual.has(key)).sort()
      const extra = [...actual].filter((key) => !expected.has(key)).sort()

      expect({ missing, extra }).toEqual({ missing: [], extra: [] })
    },
  )

  it.each(locales)('describes all four academies completely in "%s"', (code) => {
    const t = (key: string) => i18n.global.t(key, {}, { locale: code })

    for (const { id } of ACADEMIES as readonly { id: AcademyId }[]) {
      for (const field of ['name', 'shortName', 'motto', 'lecturerLabel']) {
        expect(t(`academies.${id}.${field}`)).not.toBe(`academies.${id}.${field}`)
      }
      for (const grade of GRADES) {
        expect(t(`academies.${id}.gradeLabels.${grade}`)).not.toBe(
          `academies.${id}.gradeLabels.${grade}`,
        )
      }
    }
  })

  it.each(locales)('names every subject in "%s"', (code) => {
    for (const { id } of SUBJECTS) {
      expect(i18n.global.t(`subjects.${id}`, {}, { locale: code })).not.toBe(`subjects.${id}`)
    }
  })
})

describe('plurals', () => {
  /**
   * Why there's a library here and not something home-made.
   *
   * Until chapter 21 the plural came from appending "s" - which gave
   * "Classs". In German, appending anything would break three of four
   * academies.
   */
  it.each([
    ['en', 'rebels', 'Class', 'Classes'],
    ['en', 'sith', 'Teaching', 'Teachings'],
    ['de', 'jedi', 'Lehrpfad', 'Lehrpfade'],
    ['de', 'sith', 'Lehre', 'Lehren'],
    ['de', 'empire', 'Ausbildungsfach', 'Ausbildungsfächer'],
  ])('forms %s/%s correctly: %s → %s', (code, academy, singular, plural) => {
    expect(i18n.global.t(`academies.${academy}.subjectLabel`, 1, { locale: code })).toBe(singular)
    expect(i18n.global.t(`academies.${academy}.subjectLabel`, 6, { locale: code })).toBe(plural)
  })

  it.each([
    ['en', 'rebels', 'Recruit', 'Recruits'],
    ['de', 'jedi', 'Padawan', 'Padawane'],
    ['de', 'sith', 'Akolyth', 'Akolythen'],
  ])('forms trainee labels %s/%s correctly', (code, academy, singular, plural) => {
    expect(i18n.global.t(`academies.${academy}.studentLabel`, 1, { locale: code })).toBe(singular)
    expect(i18n.global.t(`academies.${academy}.studentLabel`, 3, { locale: code })).toBe(plural)
  })
})
