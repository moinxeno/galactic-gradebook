import { watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { AVAILABLE_LOCALES, DEFAULT_LOCALE, isSupportedLocale } from '@/i18n'
import { useLocalStorage } from '@/composables/useLocalStorage'

const LOCALE_KEY = 'gradebook.locale'

/**
 * Guesses the starting language from the browser settings.
 *
 * `navigator.languages` is the user's wish list, in their order. "de-DE"
 * becomes "de" - there are no regional variants here.
 */
function detectLocale(): string {
  for (const tag of navigator.languages ?? []) {
    const short = tag.split('-')[0]
    if (isSupportedLocale(short)) return short
  }
  return DEFAULT_LOCALE
}

/**
 * Language choice: remember it, switch it, and keep `<html lang>` in step.
 *
 * The `lang` attribute is no detail: screen readers pick their pronunciation
 * from it. Without switching it, an English voice reads out German text -
 * hardly understandable.
 *
 * Call it in ONE place (LanguageSelect, which is always mounted): every call
 * creates its own `useLocalStorage` ref.
 */
export function useLocale() {
  const { locale, t } = useI18n()
  const stored = useLocalStorage<string>(LOCALE_KEY, detectLocale(), (raw, fallback) =>
    isSupportedLocale(raw) ? raw : fallback,
  )

  watchEffect(() => {
    locale.value = stored.value
    document.documentElement.lang = stored.value
    // The browser tab title belongs to the language too - otherwise it stays
    // in the language index.html was written in.
    document.title = t('app.name')
  })

  return { current: stored, available: AVAILABLE_LOCALES }
}
