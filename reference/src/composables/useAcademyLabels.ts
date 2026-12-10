import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useI18n } from 'vue-i18n'
import { GRADES, type AcademyId, type Grade } from '@/types/domain'

/**
 * An academy's terms in the current language.
 *
 * Bundles the key paths in one place, so the views don't say
 * `t('academies.' + id + '.studentLabel')` everywhere - error-prone, and hard
 * to find when renaming.
 */
export function useAcademyLabels(academyId: MaybeRefOrGetter<AcademyId | null | undefined>) {
  const { t } = useI18n()

  const base = computed(() => {
    const id = toValue(academyId)
    return id === null || id === undefined ? null : `academies.${id}`
  })

  /** Translated, or an empty string while there is no academy. */
  const key = (suffix: string) => (base.value === null ? '' : t(`${base.value}.${suffix}`))

  return {
    name: computed(() => key('name')),
    shortName: computed(() => key('shortName')),
    motto: computed(() => key('motto')),
    lecturerLabel: computed(() => key('lecturerLabel')),

    /**
     * Singular or plural, depending on the count.
     *
     * THIS is why vue-i18n is here. Until now the plural came from appending
     * "s" - which gave "Classs", and in German it would be worse. The locale
     * file says "Class | Classes", and the library knows per language which
     * form applies to which count.
     */
    studentLabel: (count: number) =>
      base.value === null ? '' : t(`${base.value}.studentLabel`, count),
    subjectLabel: (count: number) =>
      base.value === null ? '' : t(`${base.value}.subjectLabel`, count),

    /** The five grade labels as a ready table for `gradeLabel()`. */
    gradeLabels: computed<Record<Grade, string>>(
      () =>
        Object.fromEntries(GRADES.map((grade) => [grade, key(`gradeLabels.${grade}`)])) as Record<
          Grade,
          string
        >,
    ),
  }
}
